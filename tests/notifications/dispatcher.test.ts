// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  computeNextRetryDelayMs,
  isChannelAllowedForEvent,
  renderNotificationTemplate,
} from '@/lib/notifications/dispatcher';

describe('Phase 8 Notifications & Consent', () => {
  it('respects SMS and WhatsApp opt-out preferences while allowing in-app transactional notices', () => {
    const consent = {
      marketingOptIn: false,
      smsOptIn: false,
      whatsappOptIn: true,
    };

    expect(
      isChannelAllowedForEvent({
        eventType: 'booking_confirmed',
        channel: 'in_app',
        consent,
      }),
    ).toBe(true);

    expect(
      isChannelAllowedForEvent({
        eventType: 'booking_reminder',
        channel: 'sms',
        consent,
      }),
    ).toBe(false);

    expect(
      isChannelAllowedForEvent({
        eventType: 'booking_reminder',
        channel: 'whatsapp',
        consent,
      }),
    ).toBe(true);
  });

  it('renders notification templates and exponential retry backoff', () => {
    const tpl = renderNotificationTemplate('booking_confirmed', {
      bookingReference: 'BS-123456',
      providerName: 'Ikoyi Spa',
      serviceName: 'Deep Tissue Massage',
      whenLagos: 'Dec 20, 10:00 AM',
    });

    expect(tpl.title).toContain('BS-123456');
    expect(tpl.body).toContain('Ikoyi Spa');
    expect(computeNextRetryDelayMs(0)).toBe(60_000);
    expect(computeNextRetryDelayMs(1)).toBe(240_000);
    expect(computeNextRetryDelayMs(5)).toBe(3_600_000);
  });
});
