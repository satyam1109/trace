"""Verify explicitly requested foreground location with synthetic SMS and mocked AOSP fixes.

Refuses physical devices and every AVD except TraceMoneyMVP. Grants/revokes location
permissions only on that isolated emulator. Never reads a real phone's location.
Requires the app and its matching test APK to be installed before running.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = 'com.tracemymoney'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--serial', default='emulator-5580')
args = parser.parse_args()
sdk = Path(os.environ.get('ANDROID_HOME', Path.home() / 'Library/Android/sdk'))
base = [str(sdk / 'platform-tools/adb'), '-s', args.serial]


def adb(*parts, check=True):
    return subprocess.run(base + list(parts), capture_output=True, text=True, check=check, timeout=30).stdout.strip()


if not args.serial.startswith('emulator-') or adb('emu', 'avd', 'name').splitlines()[0] != 'TraceMoneyMVP':
    raise SystemExit('Only the isolated TraceMoneyMVP emulator is supported')

apk_sha = hashlib.sha256((ROOT / 'artifacts/moneynoted-android-preview.apk').read_bytes()).hexdigest()
installed = adb('shell', 'pm', 'path', PACKAGE).splitlines()[0].removeprefix('package:')
installed_bytes = subprocess.run(base + ['exec-out', 'su', '0', 'cat', installed], capture_output=True, check=True, timeout=30).stdout
assert hashlib.sha256(installed_bytes).hexdigest() == apk_sha, 'Installed APK does not match the preview artifact'

checks = []


def run_phase(phase, reference=None):
    adb('shell', 'am', 'force-stop', PACKAGE)
    reference = reference or str(time.time_ns() // 1_000_000)
    with tempfile.NamedTemporaryFile(mode='w+t') as output:
        process = subprocess.Popen(base + ['shell', 'am', 'instrument', '-w', '-e', 'phase', phase,
                                          '-e', 'reference', reference,
                                          PACKAGE + '.test/com.tracemymoney.ledger.LendingVerification'],
                                   stdout=output, stderr=subprocess.STDOUT, text=True)
        try:
            if phase == 'location':
                deadline = time.monotonic() + 30
                while time.monotonic() < deadline:
                    text = Path(output.name).read_text()
                    if 'ready=inject-location-sms' in text:
                        message = 'Your A/c XX1234 debited by INR 321.00 to Example Location via UPI. Ref ' + reference + '.'
                        adb('emu', 'sms', 'send', 'VM-HDFCBK', message)
                        break
                    if process.poll() is not None:
                        raise AssertionError(text)
                    time.sleep(0.2)
                else:
                    raise AssertionError('Native location test did not request its synthetic SMS')
            process.wait(timeout=45)
            text = Path(output.name).read_text()
            if 'INSTRUMENTATION_RESULT: result=PASS' not in text:
                raise AssertionError(text)
            section = text.split('INSTRUMENTATION_RESULT: checks=', 1)[1].split('INSTRUMENTATION_RESULT:', 1)[0]
            for name in section.strip().splitlines():
                checks.append(name)
                print('PASS: ' + name, flush=True)
        finally:
            if process.poll() is None:
                process.terminate()
                adb('shell', 'am', 'force-stop', PACKAGE, check=False)


old_services = adb('shell', 'cmd', 'location', 'is-location-enabled')
try:
    adb('shell', 'pm', 'grant', PACKAGE, 'android.permission.RECEIVE_SMS')
    adb('shell', 'pm', 'grant', PACKAGE, 'android.permission.POST_NOTIFICATIONS')
    adb('shell', 'pm', 'revoke', PACKAGE, 'android.permission.ACCESS_COARSE_LOCATION', check=False)
    run_phase('location-denied')
    adb('shell', 'pm', 'grant', PACKAGE, 'android.permission.ACCESS_COARSE_LOCATION')
    adb('shell', 'cmd', 'location', 'set-location-enabled', 'true')
    adb('shell', 'appops', 'set', PACKAGE, 'android:mock_location', 'allow')
    run_phase('location')
finally:
    adb('shell', 'cmd', 'location', 'set-location-enabled', 'true' if old_services == 'true' else 'false', check=False)
    adb('shell', 'appops', 'set', PACKAGE, 'android:mock_location', 'default', check=False)

report = {
    'version': '0.3.2', 'versionCode': 24,
    'checkedAt': datetime.now(timezone.utc).isoformat(),
    'apkSha256': apk_sha,
    'device': 'TraceMoneyMVP AOSP ARM64 emulator', 'mockLocationsOnly': True,
    'syntheticSmsOnly': True, 'physicalDeviceVerified': False, 'checks': checks,
}
destination = ROOT / 'artifacts/location-check.json'
destination.write_text(json.dumps(report, indent=2) + '\n')
print('Report: ' + str(destination), flush=True)
