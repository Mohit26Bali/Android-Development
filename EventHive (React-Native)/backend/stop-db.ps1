# Stops the database on port 3307, which TransitTrack, GreenCollect and CampusConnect use too. The normal MySQL service is not touched.
$env:MYSQL_PWD = $env:DB_PASSWORD
& 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqladmin.exe' -h 127.0.0.1 -P 3307 -u root shutdown
