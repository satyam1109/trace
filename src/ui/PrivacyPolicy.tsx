import React from 'react';
import { Linking, View } from 'react-native';
import policy from '../legal/privacyPolicy.json';
import { Button, Card, Copy } from './components';
import { ui } from './theme';

/** Bundled text is readable offline; external apps open only after a user tap. */
export function PrivacyPolicy({
  onError,
}: {
  onError: (message: string) => void;
}) {
  async function contact(url: string) {
    onError('');
    try {
      await Linking.openURL(url);
    } catch {
      onError(
        'No app could open this contact. Use the email or phone number shown below.',
      );
    }
  }
  return (
    <View style={{ gap: 24 }} testID="privacy-policy">
      <Copy muted size={12}>
        Effective {policy.effectiveDate}
      </Copy>
      <Copy>{policy.summary}</Copy>
      <Card>
        <Copy bold>Support & privacy contact</Copy>
        <Copy selectable>{policy.contact.email}</Copy>
        <Copy selectable>{policy.contact.phoneDisplay}</Copy>
        <Button
          label="Email support"
          secondary
          onPress={() => contact(`mailto:${policy.contact.email}`)}
        />
        <Button
          label="Call support"
          secondary
          onPress={() => contact(`tel:${policy.contact.phone}`)}
        />
        <Copy muted size={12}>
          Please do not send OTPs, PINs or unredacted bank messages.
        </Copy>
      </Card>
      {policy.sections.map(section => (
        <View key={section.title} style={{ gap: 12 }}>
          <Copy bold size={18} accessibilityRole="header">
            {section.title}
          </Copy>
          {section.paragraphs.map(paragraph => (
            <Copy key={paragraph} selectable>
              {paragraph}
            </Copy>
          ))}
          {'bullets' in section &&
            section.bullets?.map(bullet => (
              <View key={bullet} style={[ui.row, { alignItems: 'flex-start' }]}>
                <Copy>•</Copy>
                <Copy style={ui.fill} selectable>
                  {bullet}
                </Copy>
              </View>
            ))}
        </View>
      ))}
    </View>
  );
}
