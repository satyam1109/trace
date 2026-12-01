package com.tracemymoney.ledger

import android.animation.ValueAnimator
import android.os.Build
import android.view.MotionEvent
import android.view.ViewConfiguration
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import java.util.function.Consumer
import android.app.Activity
import android.Manifest
import android.app.AlertDialog
import android.app.Dialog
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.content.res.ColorStateList
import android.net.Uri
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.text.Editable
import android.text.InputFilter
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.ArrayAdapter
import android.widget.HorizontalScrollView
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.tracemymoney.R
import org.json.JSONObject
import java.text.NumberFormat
import java.util.Locale

/** The debit is persisted before this optional native editor opens. */
class PaymentPromptActivity : Activity() {
    companion object {
        fun launchIntent(context: Context, transactionId: String) = Intent(context, PaymentPromptActivity::class.java)
            .putExtra("transactionId", transactionId)
            // No launcher-task affinity; distinct payments must not reuse an older card's task.
            .setData(Uri.Builder().scheme("trace-payment").authority("transaction").appendPath(transactionId).build())
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS or Intent.FLAG_ACTIVITY_NO_ANIMATION)
    }
    private lateinit var prompt: Dialog
    val paymentWindow get() = prompt.window!!
    private val handler = Handler(Looper.getMainLooper())
    private var disposed = false
    private var saving = false
    private var expanded = false
    private var closing = false
    private var gestureActive = false
    private var blurListener: Consumer<Boolean>? = null
    private var sizeAnimation: ValueAnimator? = null
    private lateinit var card: LinearLayout
    private lateinit var summary: LinearLayout
    private lateinit var details: LinearLayout
    private lateinit var scroll: ScrollView
    private var discardConfirmed = false
    private var dialogOpen = false
    private var saveFailed = false
    private var popupResumed = false
    private var locationPermissionPending = false
    private var locationAfterPermission = false
    private var locationBusy = false
    private var locationSaved = false
    private var samplePayment = false
    private var locationRequest: CancellationSignal? = null
    private lateinit var locationButton: Button
    private lateinit var locationInfo: TextView
    private var dirty = false
    private var deadline = 0L
    private var draftRevision = 0
    private var lastSubmittedRevision = -1
    private var lastPersistedRevision = -1
    private var closeAfterSave = false
    private var manualSaveRequested = false
    private var showingSaved = false
    private data class Draft(val revision: Int, val recipient: String, val category: String,
        val expenseCategory: String, val remarks: String, val categorySelected: Boolean)
    private lateinit var drafts: PopupDraftWriter<Draft>
    private var restoredState: Bundle? = null
    private lateinit var transactionId: String
    private lateinit var repository: LedgerRepository
    private lateinit var countdown: TextView
    private lateinit var recipient: EditText
    private lateinit var remarks: EditText
    private lateinit var categoryButton: Button
    private var quickCategories: View? = null
    private val categoryIcons = mutableMapOf(
        "uncategorised" to "tag", "food" to "utensils", "clothes" to "shirt",
        "groceries" to "basket", "travel" to "car", "bills" to "receipt",
        "health" to "pill", "entertainment" to "tv", "other" to "dots"
    )
    private lateinit var save: Button
    private lateinit var edit: Button
    private lateinit var discard: Button
    private var category = "expense"
    private var expenseCategory = "uncategorised"
    private var categorySelected = false
    private var rememberedCategory = false
    private var darkPopup = false
    private lateinit var compactCategory: TextView
    private var choiceDialog: AlertDialog? = null
    private val options = mutableListOf(
        "uncategorised" to "Uncategorised", "food" to "Food", "clothes" to "Clothes",
        "groceries" to "Groceries", "travel" to "Travel", "bills" to "Bills & utilities",
        "health" to "Health", "entertainment" to "Entertainment", "other" to "Other", "lent" to "Lent money"
    )
    private val ticker = object : Runnable { override fun run() { tick() } }
    private val draftWriter = Runnable { persistDraft(false) }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        restoredState = state
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
        window.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        window.setLayout(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT)
        // A small activity in a separate task has an Android input sink outside
        // its bounds. Receive that area on a transparent host instead, so an
        // outside tap can dismiss without passing a click to another app.
        setContentView(View(this).apply { setOnClickListener { finish() } })
        prompt = object : Dialog(this, R.style.PaymentCardTheme) {
            override fun onTouchEvent(event: MotionEvent): Boolean {
                if (event.action == MotionEvent.ACTION_OUTSIDE) { this@PaymentPromptActivity.finish(); return true }
                return super.onTouchEvent(event)
            }
        }.apply {
            setCanceledOnTouchOutside(false)
            setOnCancelListener { this@PaymentPromptActivity.finish() }
        }
        paymentWindow.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        paymentWindow.setGravity(Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL)
        paymentWindow.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
        paymentWindow.addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH)
        paymentWindow.setDimAmount(0f)
        paymentWindow.attributes = paymentWindow.attributes.apply { y = dp(12) }

        paymentWindow.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE or WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN)
        transactionId = intent.getStringExtra("transactionId") ?: run { finish(); return }
        repository = LedgerRepository.get(this)
        drafts = PopupDraftWriter(repository.executor, { draft ->
            repository.update(transactionId, draft.recipient, draft.category, draft.expenseCategory, draft.remarks, draft.categorySelected)
        }) { draft, error ->
            runOnUiThread {
                if (error == null) {
                    lastPersistedRevision = maxOf(lastPersistedRevision, draft.revision)
                    if (draft.revision == draftRevision) { dirty = false; categorySelected = false }
                    if (!disposed && !closing) {
                        saveFailed = false
                        if (closeAfterSave && draft.revision == draftRevision) completeSave() else tick()
                    }
                } else if (!disposed && !closing && draft.revision == draftRevision) {
                    lastSubmittedRevision = -1
                    closeAfterSave = false; manualSaveRequested = false
                    failed("Could not save changes. Tap Save to retry.")
                }
            }
        }
        repository.executor.execute {
            try {
                // An older notification must also honour a subsequently enabled app lock.
                val preferences = repository.preferences()
                // Recheck after the asynchronous launch too. Explicit review
                // from a notification remains available when automatic cards are off.
                if (!preferences.optBoolean("paymentPopups", true) && !intent.getBooleanExtra("userInitiated", false)) {
                    runOnUiThread { finish() }
                    return@execute
                }
                val theme = preferences.optString("theme", "dark")
                val useDark = theme == "dark" || (theme == "system" && (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES)
                if (preferences.optBoolean("appLock", false)) {
                    runOnUiThread {
                        // Only an explicit notification tap may open the locked app.
                        // An automatic alert must never bring its homepage forward.
                        if (intent.getBooleanExtra("userInitiated", false)) {
                            startActivity(Intent(this, com.tracemymoney.MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                        }
                        finish()
                    }
                    return@execute
                }
                val record = repository.find(transactionId)
                val custom = repository.planning(record?.optBoolean("demo") ?: false).optJSONArray("categories")
                if (custom != null) for (i in 0 until custom.length()) {
                    val c = custom.getJSONObject(i); options.add(c.getString("id") to c.getString("name"))
                    categoryIcons[c.getString("id")] = c.optString("icon", "tag")
                }
                runOnUiThread {
                    if (!disposed && !isDestroyed && !isFinishing && record != null) { darkPopup = useDark; render(record) } else finish()
                }
            } catch (_: Exception) { runOnUiThread { finish() } }
        }
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private fun tint(resource: Int): Int {
        val hex = when (resource) {
        R.color.moneynoted_navy -> if (darkPopup) "#14283F" else "#FFFFFF"
        R.color.moneynoted_navy_raised -> if (darkPopup) "#1B324C" else "#E5EAF6"
        R.color.moneynoted_on_navy -> if (darkPopup) "#F1F5FC" else "#142441"
        R.color.moneynoted_gold -> if (darkPopup) "#8EB5FF" else "#2352C5"
        R.color.moneynoted_on_navy_muted -> if (darkPopup) "#AEBBD0" else "#4C5B73"
        R.color.moneynoted_danger, R.color.moneynoted_danger_on_navy -> if (darkPopup) "#FFB7BE" else "#A53542"
        else -> return getColor(resource)
        }
        return Color.parseColor(hex)
    }
    private fun text(value: String, size: Float, color: Int = tint(R.color.moneynoted_on_navy), bold: Boolean = false) = TextView(this).apply {
        text = value; textSize = size; setTextColor(color)
        if (bold) setTypeface(typeface, Typeface.BOLD)
        setPadding(0, dp(3), 0, dp(3))
    }
    private fun field(value: String, label: String, limit: Int) = EditText(this).apply {
        setText(value); hint = label; contentDescription = label
        setTextColor(tint(R.color.moneynoted_on_navy)); setHintTextColor(tint(R.color.moneynoted_on_navy_muted))
        background = GradientDrawable().apply {
            setColor(tint(R.color.moneynoted_navy_raised)); cornerRadius = dp(12).toFloat()
            setStroke(dp(1), if (darkPopup) 0xFF384458.toInt() else 0xFFCCD4E4.toInt())
        }
        setPadding(dp(14), dp(12), dp(14), dp(12))
        filters = arrayOf(InputFilter.LengthFilter(limit)); textSize = 16f
        minimumHeight = dp(48)
    }
    private fun watch(field: EditText) {
        field.setOnFocusChangeListener { _, focused -> if (focused) interact() }
        field.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}
            override fun afterTextChanged(s: Editable?) { changed() }
        })
    }
    private fun button(label: String, primary: Boolean = false) = Button(this).apply {
        text = label; minimumHeight = dp(48); isAllCaps = false
        textSize = 14f; setPadding(dp(14), dp(8), dp(14), dp(8))
        background = GradientDrawable().apply { setColor(tint(if (primary) R.color.moneynoted_gold else R.color.moneynoted_navy_raised)); cornerRadius = dp(14).toFloat() }
        setTextColor(if (primary) Color.parseColor(if (darkPopup) "#142441" else "#FFFFFF") else tint(R.color.moneynoted_on_navy))
    }

    private fun render(record: JSONObject) {
        val state = restoredState
        category = state?.getString("category") ?: record.getString("category")
        expenseCategory = state?.getString("expenseCategory") ?: record.getString("expenseCategory")
        categorySelected = state?.getBoolean("categorySelected") ?: false
        rememberedCategory = record.optString("categorySource") == "vendor"
        expanded = state?.getBoolean("expanded") ?: false
        card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(22), dp(10), dp(22), dp(18))
            background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0x18FFFFFF, 0x00FFFFFF)).apply {
                cornerRadius = dp(18).toFloat(); setStroke(dp(1), if (darkPopup) 0x998BA6D8.toInt() else 0xD9FFFFFF.toInt())
            }
            clipToOutline = true; isFocusableInTouchMode = true
        }
        summary = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; minimumHeight = dp(48); isClickable = true
            contentDescription = if (expanded) "Collapse payment details" else "Show payment details"
            setOnClickListener { setExpanded(!expanded) }
        }
        val handleArea = LinearLayout(this).apply {
            gravity = Gravity.CENTER; minimumHeight = dp(22)
            addView(View(this@PaymentPromptActivity).apply {
                background = GradientDrawable().apply { setColor(0x88BBC5D5.toInt()); cornerRadius = dp(3).toFloat() }
            }, LinearLayout.LayoutParams(dp(36), dp(4)))
        }
        summary.addView(handleArea)
        attachDrag(summary)
        card.addView(summary)
        details = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; visibility = if (expanded) View.VISIBLE else View.GONE
        }
        summary.addView(text("moneynoted.  /  PAYMENT DETECTED", 11f, tint(R.color.moneynoted_on_navy_muted)))
        summary.addView(text(NumberFormat.getCurrencyInstance(Locale.forLanguageTag("en-IN"))
            .format(record.getLong("amountPaise") / 100.0), 34f, tint(R.color.moneynoted_gold)).apply {
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            })
        val suffix = record.getString("account").takeIf { it.isNotEmpty() }?.let { " · ••$it" }.orEmpty()
        summary.addView(text("To ${record.optString("recipient").ifEmpty { "Unknown recipient" }}", 14f).apply {
            maxLines = 2; ellipsize = android.text.TextUtils.TruncateAt.END
        })
        summary.addView(text("${record.getString("method")} · ${record.getString("bank")}$suffix", 12f, tint(R.color.moneynoted_on_navy_muted)))
        compactCategory = text("", 13f, tint(R.color.moneynoted_gold)).apply { contentDescription = "Payment category" }
        summary.addView(compactCategory)
        countdown = text("", 13f, tint(R.color.moneynoted_on_navy_muted))
        countdown.accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_NONE
        details.addView(countdown)
        recipient = field(state?.getString("recipient") ?: record.optString("recipient"), "Recipient (optional)", 100).apply {
            setSingleLine(true)
            visibility = if (state?.getBoolean("recipientVisible") == true) View.VISIBLE else View.GONE
        }
        details.addView(recipient)
        details.addView(text("Category (optional)", 13f, tint(R.color.moneynoted_on_navy_muted)),
            LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(14) })
        categoryButton = button("").apply {
            contentDescription = "Choose category"; gravity = Gravity.START or Gravity.CENTER_VERTICAL
            compoundDrawablePadding = dp(10)
            setOnClickListener { showCategory() }
        }
        details.addView(categoryButton, LinearLayout.LayoutParams(-1, dp(54)).apply { topMargin = dp(6) })
        val suggestions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("food", "groceries", "travel").forEachIndexed { index, code ->
            val label = options.first { it.first == code }.second
            suggestions.addView(button(label).apply {
                contentDescription = "Quick category: $label"
                compoundDrawablePadding = dp(6)
                setCompoundDrawables(categoryDrawable(code, 26), null, null, null)
                setOnClickListener { chooseCategory(code) }
            }, LinearLayout.LayoutParams(-2, dp(48)).apply { if (index > 0) marginStart = dp(8) })
        }
        quickCategories = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false; addView(suggestions)
            visibility = if (expenseCategory == "uncategorised" && category == "expense") View.VISIBLE else View.GONE
        }
        details.addView(quickCategories, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(8) })
        updateCategoryLabel()
        details.addView(text("Remarks (optional)", 13f, tint(R.color.moneynoted_on_navy_muted)),
            LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(16) })
        remarks = field(state?.getString("remarks") ?: record.optString("remarks"), "Payment remarks", 500).apply {
            hint = "Add a note"; minLines = 1; maxLines = 3
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE or android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        }
        details.addView(remarks, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(6) })
        samplePayment = record.optBoolean("demo")
        locationSaved = !record.isNull("location")
        locationButton = button(if (locationSaved) "Location added" else "Add current location").apply {
            contentDescription = "Add current location"
            isEnabled = !samplePayment && !locationSaved
            background = ColorDrawable(Color.TRANSPARENT)
            setTextColor(tint(R.color.moneynoted_gold))
            gravity = Gravity.START or Gravity.CENTER_VERTICAL
            setOnClickListener { addLocation() }
        }
        details.addView(locationButton, LinearLayout.LayoutParams(-1, dp(48)).apply { topMargin = dp(12) })
        locationInfo = text(when {
            samplePayment -> "Location is not collected for sample payments."
            locationSaved -> "Location already saved with this entry."
            else -> "Optional · adds your approximate location now, only when tapped."
        }, 11f, tint(R.color.moneynoted_on_navy_muted)).apply { accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE }
        details.addView(locationInfo)
        watch(recipient); watch(remarks)
        details.addView(View(this).apply {
            background = ColorDrawable(if (darkPopup) 0xFF384458.toInt() else 0xFFCCD4E4.toInt())
        }, LinearLayout.LayoutParams(-1, dp(1)).apply { topMargin = dp(16); bottomMargin = dp(16) })
        val buttons = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, dp(12), 0, 0) }
        edit = button("Edit details").apply {
            contentDescription = "Edit details"
            setOnClickListener { interact(); recipient.visibility = View.VISIBLE; resizeSheet(true); recipient.requestFocus() }
        }
        save = button("Save", true).apply { setOnClickListener { persistDraft(true, force = true) } }
        discard = button("Discard").apply {
            setTextColor(tint(R.color.moneynoted_danger_on_navy)); setOnClickListener { showDiscard() }
        }
        details.addView(save, LinearLayout.LayoutParams(-1, dp(52)))
        buttons.addView(edit, LinearLayout.LayoutParams(0, dp(48), 1f).apply { marginEnd = dp(6) })
        buttons.addView(discard, LinearLayout.LayoutParams(0, dp(48), 1f).apply { marginStart = dp(6) })
        details.addView(buttons)
        card.addView(details)
        scroll = ScrollView(this).apply { isFillViewport = false; addView(card); clipToOutline = true }
        prompt.setContentView(scroll)
        // Hide the complete window before its first frame, including its background.
        // Only the small card springs in; the transparent host never animates.
        val animateEntrance = state == null && motionEnabled()
        paymentWindow.decorView.alpha = if (animateEntrance) 0f else 1f
        prompt.show()
        if (Build.VERSION.SDK_INT >= 31) {
            blurListener = Consumer { enabled -> applyGlass(enabled) }
            windowManager.addCrossWindowBlurEnabledListener(mainExecutor, blurListener!!)
            applyGlass(windowManager.isCrossWindowBlurEnabled)
        } else applyGlass(false)
        card.requestFocus()
        applyWindowMode()
        paymentWindow.setLayout(sheetWidth(), WindowManager.LayoutParams.WRAP_CONTENT)
        scroll.post {
            if (!disposed && !closing) {
                resizeSheet(false)
                if (animateEntrance) paymentWindow.decorView.apply {
                    translationY = height.toFloat() + dp(24); scaleX = 0.98f; scaleY = 0.98f
                    animate().translationY(0f).scaleX(1f).scaleY(1f).alpha(1f).setDuration(480).setStartDelay(0).setInterpolator(OvershootInterpolator(0.45f)).start()
                }
            }
        }
        dirty = state?.getBoolean("dirty") ?: false
        if (dirty) draftRevision = 1
        // A notification opened later also gets a fresh visible paymentWindow. Clock
        // changes cannot shorten the interaction window; rotation preserves it.
        deadline = state?.getLong("deadline")?.takeIf { it > 0 } ?: (SystemClock.elapsedRealtime() + 5_000)
        tick()
        if (dirty) handler.post(draftWriter)
        if (state?.getBoolean("manualSaving") == true) handler.post { persistDraft(true, force = true) }
    }

    private fun sheetWidth() = minOf((resources.displayMetrics.widthPixels * 0.92).toInt(), dp(440))
    private fun motionEnabled() = Build.VERSION.SDK_INT < 26 || ValueAnimator.areAnimatorsEnabled()
    private fun applyGlass(enabled: Boolean) {
        if (disposed) return
        if (Build.VERSION.SDK_INT >= 31) paymentWindow.setBackgroundBlurRadius(if (enabled) dp(28) else 0)
        paymentWindow.setBackgroundDrawable(GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
            if (enabled) intArrayOf((tint(R.color.moneynoted_navy) and 0x00FFFFFF) or 0xE6000000.toInt(), (tint(R.color.moneynoted_navy) and 0x00FFFFFF) or 0xEB000000.toInt())
            else intArrayOf(if (darkPopup) Color.parseColor("#203B57") else tint(R.color.moneynoted_navy), tint(R.color.moneynoted_navy))).apply { cornerRadius = dp(18).toFloat() })
    }
    private fun applyWindowMode() {
        if (expanded) {
            paymentWindow.clearFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL)
            paymentWindow.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
            paymentWindow.setDimAmount(0.16f)
        } else {
            paymentWindow.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
            paymentWindow.addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH)
            paymentWindow.setDimAmount(0f)
        }
    }
    private fun setExpanded(value: Boolean) {
        if (disposed || closing || saving) return
        interact()
        if (expanded == value) return
        expanded = value
        summary.contentDescription = if (expanded) "Collapse payment details" else "Show payment details"
        if (!expanded) {
            (getSystemService(INPUT_METHOD_SERVICE) as android.view.inputmethod.InputMethodManager)
                .hideSoftInputFromWindow(card.windowToken, 0)
            card.requestFocus()
        }
        resizeSheet(true)
        applyWindowMode()
    }
    private fun resizeSheet(animate: Boolean) {
        sizeAnimation?.cancel()
        val from = paymentWindow.decorView.height.takeIf { it > 0 } ?: card.height
        details.visibility = if (expanded) View.VISIBLE else View.GONE
        card.measure(View.MeasureSpec.makeMeasureSpec(sheetWidth(), View.MeasureSpec.EXACTLY),
            View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED))
        val target = minOf(card.measuredHeight, (resources.displayMetrics.heightPixels * 0.82).toInt())
        scroll.scrollTo(0, 0)
        if (!animate || !motionEnabled() || from <= 0) {
            details.alpha = 1f; paymentWindow.setLayout(sheetWidth(), target); return
        }
        details.alpha = if (expanded) 0f else 1f
        sizeAnimation = ValueAnimator.ofInt(from, target).apply {
            duration = 260; interpolator = DecelerateInterpolator()
            addUpdateListener { paymentWindow.setLayout(sheetWidth(), it.animatedValue as Int) }
            start()
        }
        if (expanded) details.animate().alpha(1f).setStartDelay(70).setDuration(190).start()
    }
    private fun attachDrag(view: View) {
        var startY = 0f; var startX = 0f
        val slop = ViewConfiguration.get(this).scaledTouchSlop
        view.setOnTouchListener { target, event ->
            if (closing || saving) return@setOnTouchListener true
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    startY = event.rawY; startX = event.rawX; gestureActive = true
                    handler.removeCallbacks(ticker); target.parent.requestDisallowInterceptTouchEvent(true)
                }
                MotionEvent.ACTION_MOVE -> {
                    val delta = event.rawY - startY
                    if (motionEnabled()) paymentWindow.decorView.translationY = delta.coerceIn(-dp(24).toFloat(), dp(56).toFloat()) * 0.3f
                }
                MotionEvent.ACTION_UP -> {
                    gestureActive = false; target.parent.requestDisallowInterceptTouchEvent(false)
                    paymentWindow.decorView.animate().translationY(0f).setDuration(if (motionEnabled()) 150 else 0).start()
                    val delta = event.rawY - startY
                    when {
                        delta < -dp(32) -> setExpanded(true)
                        delta > dp(48) -> if (expanded) setExpanded(false) else finish()
                        kotlin.math.abs(delta) < slop && kotlin.math.abs(event.rawX - startX) < slop -> target.performClick()
                        else -> interact()
                    }
                }
                MotionEvent.ACTION_CANCEL -> {
                    gestureActive = false; target.parent.requestDisallowInterceptTouchEvent(false)
                    paymentWindow.decorView.translationY = 0f; interact()
                }
            }
            true
        }
    }
    override fun dispatchTouchEvent(event: MotionEvent): Boolean {
        if (event.action == MotionEvent.ACTION_OUTSIDE) { finish(); return true }
        return super.dispatchTouchEvent(event)
    }
    override fun finish() {
        if (disposed || !::card.isInitialized || !motionEnabled()) { super.finish(); return }
        if (closing) return
        persistDraft(false)
        closing = true; gestureActive = false; handler.removeCallbacks(ticker); handler.removeCallbacks(draftWriter)
        sizeAnimation?.cancel()
        paymentWindow.decorView.animate().translationY(paymentWindow.decorView.height.toFloat() + dp(24)).alpha(0f)
            .setDuration(180).setStartDelay(0).withEndAction { super.finish() }.start()
    }

    private fun updateCategoryLabel() {
        val code = if (category == "lent") "lent" else expenseCategory
        val label = options.firstOrNull { it.first == code }?.second ?: "Uncategorised"
        categoryButton.text = if (code == "uncategorised") "Choose category  ▾" else "$label  ▾"
        categoryButton.setCompoundDrawables(categoryDrawable(code), null, null, null)
        quickCategories?.visibility = if (category == "expense" && code == "uncategorised") View.VISIBLE else View.GONE
        compactCategory.visibility = if (category == "expense" && expenseCategory != "uncategorised") View.VISIBLE else View.GONE
        compactCategory.text = label + if (rememberedCategory && !categorySelected) " · Remembered" else ""
    }
    private fun categoryDrawable(code: String, size: Int = 32): android.graphics.drawable.Drawable? {
        if (code == "lent") return null
        val resource = when (categoryIcons[code]) {
            "utensils" -> R.drawable.category_utensils
            "basket" -> R.drawable.category_basket
            "shirt" -> R.drawable.category_shirt
            "car" -> R.drawable.category_car
            "pill" -> R.drawable.category_pill
            "receipt" -> R.drawable.category_receipt
            "tv" -> R.drawable.category_tv
            "dots" -> R.drawable.category_dots
            else -> R.drawable.category_tag
        }
        return getDrawable(resource)?.mutate()?.apply { setBounds(0, 0, dp(size), dp(size)) }
    }
    private fun chooseCategory(code: String) {
        categorySelected = true
        category = if (code == "lent") "lent" else "expense"
        expenseCategory = if (code == "lent") "uncategorised" else code
        updateCategoryLabel(); changed(); resizeSheet(true)
    }
    private fun interact() {
        if (disposed || saving || closing) return
        deadline = SystemClock.elapsedRealtime() + 10_000
        handler.removeCallbacks(ticker)
        tick()
    }
    private fun changed() {
        dirty = true; draftRevision++
        interact()
        handler.removeCallbacks(draftWriter)
        handler.postDelayed(draftWriter, 250)
    }
    private fun showCategory() {
        interact(); dialogOpen = true
        handler.removeCallbacks(ticker)
        countdown.text = "Choose a category · your payment is already saved"
        val selected = if (category == "lent") "lent" else expenseCategory
        val adapter = object : ArrayAdapter<String>(this, android.R.layout.simple_list_item_single_choice, options.map { it.second }) {
            override fun getView(position: Int, convertView: View?, parent: android.view.ViewGroup): View {
                return (super.getView(position, convertView, parent) as TextView).apply {
                    minimumHeight = dp(56); setPadding(dp(20), dp(8), dp(20), dp(8))
                    setTextColor(tint(R.color.moneynoted_on_navy)); compoundDrawablePadding = dp(12)
                    setCompoundDrawables(categoryDrawable(options[position].first), null, null, null)
                }
            }
        }
        choiceDialog = AlertDialog.Builder(this, if (darkPopup) R.style.PaymentChoiceDark else R.style.PaymentChoiceLight).setTitle("Category (optional)")
            .setSingleChoiceItems(adapter, options.indexOfFirst { it.first == selected }) { dialog, which ->
                chooseCategory(options[which].first); dialog.dismiss()
            }.setNegativeButton("Cancel", null).create().also { dialog ->
                dialog.setOnDismissListener { dialogOpen = false; if (!disposed && !saving) interact() }
                dialog.show()
                dialog.window?.setBackgroundDrawable(GradientDrawable().apply { setColor(tint(R.color.moneynoted_navy)); cornerRadius = dp(18).toFloat() })
            }
    }
    private fun showDiscard() {
        dialogOpen = true; handler.removeCallbacks(ticker)
        countdown.text = "Your payment stays saved unless you confirm discard"
        choiceDialog = AlertDialog.Builder(this, if (darkPopup) R.style.PaymentChoiceDark else R.style.PaymentChoiceLight).setTitle("Discard this entry?")
            .setMessage("Remove this payment from MoneyNoted? This cannot be undone. Your bank payment and SMS stay unchanged.")
            .setNegativeButton("Keep entry", null)
            .setPositiveButton("Discard entry") { _, _ ->
                saving = true; discardConfirmed = true; controls(false)
                handler.removeCallbacks(draftWriter)
                repository.executor.execute {
                    try {
                        repository.discard(transactionId); PaymentNotifications.cancel(this, transactionId)
                        runOnUiThread { finish() }
                    } catch (_: Exception) { runOnUiThread { discardConfirmed = false; failed("Could not discard. Please try again.") } }
                }
            }.create().also { dialog ->
                dialog.setOnDismissListener { dialogOpen = false; if (!disposed && !saving) interact() }
                dialog.show()
                dialog.window?.setBackgroundDrawable(GradientDrawable().apply { setColor(tint(R.color.moneynoted_navy)); cornerRadius = dp(18).toFloat() })
                dialog.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(tint(R.color.moneynoted_danger))
            }
    }
    private fun controls(enabled: Boolean) {
        listOf(recipient, remarks, categoryButton, edit, save, discard).forEach { it.isEnabled = enabled }
        summary.isEnabled = enabled
        ((quickCategories as? HorizontalScrollView)?.getChildAt(0) as? LinearLayout)?.let { row ->
            for (i in 0 until row.childCount) row.getChildAt(i).isEnabled = enabled
        }
        locationButton.isEnabled = enabled && !samplePayment && !locationSaved && !locationBusy && !locationPermissionPending
    }
    private fun tick() {
        if (disposed || saving || closing || gestureActive || dialogOpen || saveFailed || locationBusy || locationPermissionPending) return
        val remaining = deadline - SystemClock.elapsedRealtime()
        if (remaining <= 0) { persistDraft(true); return }
        countdown.text = "Payment recorded · closes in ${kotlin.math.ceil(remaining / 1000.0).toInt()}s"
        handler.removeCallbacks(ticker); handler.postDelayed(ticker, 100)
    }

    private fun addLocation() {
        if (!popupResumed || disposed || closing || saving || samplePayment || locationSaved || locationBusy || locationPermissionPending) return
        interact()
        if (PaymentLocation.foregroundGranted(this)) { captureLocation(); return }
        locationPermissionPending = true
        handler.removeCallbacks(ticker)
        locationButton.isEnabled = false
        locationInfo.text = "Allow approximate location to add it once. The payment is already saved."
        try { requestPermissions(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION), 6104) }
        catch (_: Exception) {
            locationPermissionPending = false
            locationButton.isEnabled = true
            locationInfo.text = "Location permission is unavailable. Your payment stays saved."
            interact()
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != 6104 || !locationPermissionPending) return
        locationPermissionPending = false
        if (disposed || closing || isFinishing) return
        if (PaymentLocation.foregroundGranted(this)) {
            locationAfterPermission = true
            if (popupResumed) { locationAfterPermission = false; captureLocation() }
        } else {
            locationButton.isEnabled = true
            locationInfo.text = "Location not added. You can retry or allow it in Android Settings. Your payment stays saved."
            interact()
        }
    }

    private fun captureLocation() {
        if (!popupResumed || disposed || closing || saving || locationBusy || locationSaved) return
        locationBusy = true; handler.removeCallbacks(ticker)
        locationButton.isEnabled = false
        locationInfo.text = "Finding an approximate location…"
        locationRequest = PaymentLocation.capture(this, { popupResumed && !closing && !disposed }) { capture ->
            locationRequest = null
            repository.executor.execute {
                var recorded: JSONObject? = null
                var status = capture.status
                try {
                    repository.attachLocation(transactionId, capture)
                    recorded = repository.find(transactionId)?.optJSONObject("location")
                } catch (_: Exception) { status = "save_error" }
                runOnUiThread {
                    locationBusy = false
                    if (disposed || closing || isFinishing) return@runOnUiThread
                    locationSaved = recorded != null
                    locationButton.text = if (locationSaved) "Location added" else "Add current location"
                    locationButton.isEnabled = !locationSaved
                    locationInfo.text = if (recorded != null) {
                        val at = java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT)
                            .format(java.util.Date(recorded!!.getLong("capturedAt")))
                        "Approximate location added $at · this may differ from the payment location."
                    } else when (status) {
                        "services_disabled" -> "Phone location is off. Turn it on in Android Settings and retry."
                        "permission_required" -> "Location permission was not granted. Your payment stays saved."
                        "cancelled", "foreground_required" -> "Location request stopped. Tap again to retry."
                        "save_error" -> "Could not save location. Your payment stays saved; please retry."
                        else -> "No fresh location found. Your payment stays saved; tap again to retry."
                    }
                    resizeSheet(false)
                    interact()
                }
            }
        }
    }
    private fun failed(message: String) {
        saving = false; setExpanded(true); saveFailed = true; controls(true)
        save.text = "Save"
        handler.removeCallbacks(ticker)
        countdown.text = message
    }
    private fun persistDraft(close: Boolean, force: Boolean = false) {
        if (disposed || saving || closing || discardConfirmed || !::recipient.isInitialized) return
        handler.removeCallbacks(draftWriter)
        if (close) {
            closeAfterSave = true; manualSaveRequested = force
            saving = true; controls(false); handler.removeCallbacks(ticker)
            save.text = "Saving…"
            countdown.text = "Saving your changes…"
            (getSystemService(INPUT_METHOD_SERVICE) as android.view.inputmethod.InputMethodManager)
                .hideSoftInputFromWindow(card.windowToken, 0)
        }
        if (!dirty && !force) {
            if (close) completeSave()
            return
        }
        if (draftRevision == lastPersistedRevision) { if (close) completeSave(); return }
        if (draftRevision == lastSubmittedRevision) return
        lastSubmittedRevision = draftRevision
        drafts.submit(Draft(draftRevision, recipient.text.toString(), category, expenseCategory,
            remarks.text.toString(), categorySelected))
    }
    private fun completeSave() {
        PaymentNotifications.cancel(this, transactionId)
        if (manualSaveRequested) showSavedAcknowledgement() else finish()
    }
    private fun showSavedAcknowledgement() {
        if (showingSaved || disposed || closing) return
        showingSaved = true; expanded = false
        summary.visibility = View.GONE; details.visibility = View.GONE
        val green = Color.parseColor(if (darkPopup) "#70DCA4" else "#137744")
        val feedback = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(64); setPadding(0, dp(8), 0, dp(8))
        }
        val tick = ImageView(this).apply {
            setImageResource(R.drawable.ic_saved_check); imageTintList = ColorStateList.valueOf(green)
            setPadding(dp(9), dp(9), dp(9), dp(9))
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL; setColor(Color.parseColor(if (darkPopup) "#183F30" else "#E2F5EA"))
            }
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        feedback.addView(tick, LinearLayout.LayoutParams(dp(42), dp(42)).apply { marginEnd = dp(12) })
        val label = if (category == "expense") "Expense saved" else "Entry saved"
        val words = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(text(label, 16f, tint(R.color.moneynoted_on_navy), true).apply {
                accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            })
            addView(text(if (samplePayment) "Sample entry · saved on this phone" else "Saved on this phone", 12f, tint(R.color.moneynoted_on_navy_muted)))
        }
        feedback.addView(words, LinearLayout.LayoutParams(0, -2, 1f))
        card.addView(feedback)
        card.requestFocus(); applyWindowMode(); resizeSheet(true)
        if (motionEnabled()) {
            tick.scaleX = 0.8f; tick.scaleY = 0.8f
            tick.animate().scaleX(1f).scaleY(1f).setDuration(180).setInterpolator(OvershootInterpolator(0.6f)).start()
        }
        feedback.announceForAccessibility(label)
        handler.postDelayed({ if (!disposed && !closing) finish() }, 700)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        if (::recipient.isInitialized) {
            outState.putString("recipient", recipient.text.toString()); outState.putString("remarks", remarks.text.toString())
            outState.putString("category", category); outState.putString("expenseCategory", expenseCategory)
            outState.putBoolean("recipientVisible", recipient.visibility == View.VISIBLE)
            outState.putBoolean("categorySelected", categorySelected); outState.putBoolean("expanded", expanded); outState.putBoolean("dirty", dirty); outState.putLong("deadline", deadline)
            outState.putBoolean("manualSaving", manualSaveRequested && closeAfterSave)
        }
        super.onSaveInstanceState(outState)
    }
    override fun onResume() {
        super.onResume()
        popupResumed = true
        if (locationAfterPermission && !disposed && !closing) {
            locationAfterPermission = false
            captureLocation()
        }
    }
    override fun onPause() {
        popupResumed = false
        locationRequest?.cancel(); locationRequest = null
        // Back/outside taps and app switches retain optional edits too. The
        // repository only updates existing IDs, so late writes cannot resurrect a discard.
        if (!isChangingConfigurations && !discardConfirmed) persistDraft(false)
        super.onPause()
        // An outside tap may switch to another task before ACTION_OUTSIDE is
        // delivered. Do not leave a stale card behind that task to reopen later.
        if (!locationPermissionPending && !isChangingConfigurations && !isFinishing && !closing) finish()
    }
    override fun onDestroy() {
        locationRequest?.cancel(); locationRequest = null
        if (!discardConfirmed) persistDraft(false)
        disposed = true; handler.removeCallbacksAndMessages(null)
        sizeAnimation?.cancel(); if (::card.isInitialized) paymentWindow.decorView.animate().cancel()
        if (::prompt.isInitialized) prompt.dismiss()
        if (Build.VERSION.SDK_INT >= 31) blurListener?.let { windowManager.removeCrossWindowBlurEnabledListener(it) }
        choiceDialog?.setOnDismissListener(null); choiceDialog?.dismiss()
        super.onDestroy()
    }
}
