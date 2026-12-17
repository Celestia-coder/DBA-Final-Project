@echo off
rem Rebuilds the brewlevard database from scratch (drops it first).
rem Usage: reset.bat [mysql user]     (mysql.exe must be on your PATH; it asks for the password)
cd /d "%~dp0"
set DBUSER=%1
if "%DBUSER%"=="" set DBUSER=root
echo This DROPS and recreates the brewlevard database.
pause
for %%f in (01_schema.sql 02_data.sql 03_views.sql 04_procedures.sql) do (
  echo Running %%f ...
  mysql -u %DBUSER% -p < %%f
  if errorlevel 1 (echo FAILED on %%f & exit /b 1)
)
echo Done. 05_demo_script.sql is the demo; run it in Workbench.
