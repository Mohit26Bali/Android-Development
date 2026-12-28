# Prints the real columns, keys and indexes of the changed tables from the throwaway database (read-only).
# Run:  .\run-checks.ps1 -Test schema-dump
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
& $my -uroot -N -e "SELECT table_name, column_name, column_type, is_nullable, column_key, column_default FROM information_schema.columns WHERE table_schema='venuehub_apitest' AND table_name IN ('reservations','reservation_slots','facilities','booking_purposes','payments') ORDER BY table_name, ordinal_position;"
"--- foreign keys"
& $my -uroot -N -e "SELECT table_name, column_name, referenced_table_name FROM information_schema.key_column_usage WHERE table_schema='venuehub_apitest' AND referenced_table_name IS NOT NULL ORDER BY table_name;"
"--- unique indexes"
& $my -uroot -N -e "SELECT table_name, index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema='venuehub_apitest' AND non_unique=0 AND index_name<>'PRIMARY' GROUP BY table_name, index_name;"
"--- tables"
& $my -uroot -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='venuehub_apitest';"
