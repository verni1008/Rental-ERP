-- Email log and suppression list (DATA_MODEL.md).
-- email_messages: kept 12 months. email_suppressions: kept. Neither stores an email address:
-- only an HMAC (FIELD_HASH_KEY) of the normalised address.
CREATE TABLE email_messages (
  id uuid PRIMARY KEY,
  template text NOT NULL,
  locale text NOT NULL,
  to_hash text NOT NULL,
  related_type text,
  related_id text,
  provider_message_id text,
  status text NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'suppressed')),
  error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX email_messages_to_hash_idx ON email_messages (to_hash);

CREATE TABLE email_suppressions (
  email_hash text PRIMARY KEY,
  reason text NOT NULL CHECK (reason IN ('unsubscribed', 'bounced', 'complained')),
  at timestamptz NOT NULL DEFAULT now()
);
