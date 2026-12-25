BEGIN;
CREATE SCHEMA demo_limits;
REVOKE ALL ON SCHEMA demo_limits FROM PUBLIC;

-- A instalação começa sem política. O mantenedor libera cada ambiente após conferir a cota.
CREATE TABLE demo_limits.policy (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  per_client integer NOT NULL CHECK (per_client > 0),
  per_minute integer NOT NULL CHECK (per_minute > 0),
  per_day integer NOT NULL CHECK (per_day >= per_minute)
);
CREATE TABLE demo_limits.clients (
  client_key bytea PRIMARY KEY,
  window_id bigint NOT NULL,
  requests integer NOT NULL
);
CREATE TABLE demo_limits.attempts (reserved_at timestamptz NOT NULL);
CREATE INDEX ON demo_limits.attempts (reserved_at);

CREATE FUNCTION demo_limits.admit(client_key bytea, window_id bigint)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  limits demo_limits.policy%ROWTYPE;
  instant timestamptz;
  current_window bigint;
  minute_count bigint;
  day_count bigint;
BEGIN
  -- A mesma linha serializa a admissão e a alteração dos tetos entre instâncias.
  SELECT * INTO STRICT limits FROM demo_limits.policy WHERE singleton FOR UPDATE;
  instant := clock_timestamp();
  current_window := floor(extract(epoch FROM instant) / 60);

  IF client_key IS NOT NULL THEN
    IF window_id IS DISTINCT FROM current_window OR length(client_key) <> 32 THEN
      RAISE EXCEPTION 'Janela ou identificador inválido';
    END IF;
    DELETE FROM demo_limits.clients c WHERE c.window_id < current_window;
    INSERT INTO demo_limits.clients AS c VALUES (client_key, window_id, 1)
      ON CONFLICT ON CONSTRAINT clients_pkey DO UPDATE
      SET requests = c.requests + 1 WHERE c.requests < limits.per_client;
    RETURN FOUND;
  END IF;

  IF window_id IS NOT NULL THEN
    RAISE EXCEPTION 'Reserva global inválida';
  END IF;
  DELETE FROM demo_limits.attempts WHERE reserved_at <= instant - interval '24 hours';
  SELECT count(*) FILTER (WHERE reserved_at > instant - interval '60 seconds'), count(*)
    INTO minute_count, day_count FROM demo_limits.attempts;
  IF minute_count >= limits.per_minute OR day_count >= limits.per_day THEN
    RETURN false;
  END IF;
  INSERT INTO demo_limits.attempts VALUES (instant);
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION demo_limits.admit(bytea, bigint) FROM PUBLIC;
COMMIT;
