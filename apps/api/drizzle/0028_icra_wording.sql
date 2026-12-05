-- Wording (owner feedback of 5 Dec 2026, point 25): "yoxlama" becomes "icra" everywhere. Data only, no schema change.
-- The fourth default structure type is renamed in every organisation that still has its default name.
UPDATE "site_types" SET "name" = 'İcra nöqtəsi' WHERE "name" = 'Yoxlama nöqtəsi';
