CREATE TABLE public.access_code_usage (
  code_hash text PRIMARY KEY CHECK (code_hash ~ '^[0-9a-f]{64}$'),
  anzahl integer NOT NULL DEFAULT 0,
  letzte_nutzung date
);
GRANT ALL ON public.access_code_usage TO service_role;
ALTER TABLE public.access_code_usage ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_access_code(_hash text, _limit integer)
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.access_code_usage AS u (code_hash, anzahl, letzte_nutzung)
  SELECT _hash, 1, current_date WHERE _limit > 0
  ON CONFLICT (code_hash) DO UPDATE SET anzahl = u.anzahl + 1, letzte_nutzung = current_date
  WHERE u.anzahl < _limit
  RETURNING anzahl;
$$;
REVOKE ALL ON FUNCTION public.consume_access_code(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_access_code(text, integer) TO service_role;