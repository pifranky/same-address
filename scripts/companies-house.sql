-- Run from the directory containing the unzipped Basic Company Data CSV.
-- Use the all-in-one file or one set of parts. Set this glob to match that set.
SET VARIABLE company_csv = 'BasicCompanyData*.csv';

CREATE OR REPLACE TEMP VIEW registrations AS
SELECT
    CompanyName,
    upper(trim("RegAddress.AddressLine1")) AS line1,
    replace(upper(trim("RegAddress.PostCode")), ' ', '') AS postcode,
    IncorporationDate,
    CompanyStatus
FROM read_csv(getvariable('company_csv'), header = true, all_varchar = true, union_by_name = true);

-- 1. Find the 50 busiest registered addresses, grouped by first line and postcode.
SELECT postcode, line1, count(*) AS company_count
FROM registrations
WHERE postcode <> '' AND line1 <> ''
GROUP BY postcode, line1
ORDER BY company_count DESC, postcode, line1
LIMIT 50;

-- 2. Paste an address from query 1 into these variables and run the export.
SET VARIABLE postcode = 'EXAMPLE POSTCODE';
SET VARIABLE line1 = 'EXAMPLE ADDRESS LINE';

COPY (
    SELECT CompanyName, IncorporationDate, CompanyStatus
    FROM registrations
    WHERE postcode = replace(upper(trim(getvariable('postcode'))), ' ', '')
      AND line1 = upper(trim(getvariable('line1')))
    ORDER BY try_strptime(trim(IncorporationDate), '%d/%m/%Y') NULLS LAST, CompanyName, CompanyStatus
) TO 'address.csv' (FORMAT CSV, HEADER);
