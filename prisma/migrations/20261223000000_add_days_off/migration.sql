-- Days off: a tutor says which shift they'll miss, and the website shows it.
-- Additive only: main keeps running against the same database while this ships.

-- Private. Finds a tutor's shifts from the ID they type on the day-off form.
ALTER TABLE "Tutor" ADD COLUMN "studentId" TEXT;

-- The key in the day-off link William sends tutors. Null while it's turned off.
ALTER TABLE "SiteSettings" ADD COLUMN "dayOffCode" TEXT;

-- Kept by student ID, not by tutor row: Publish deletes and rebuilds those.
CREATE TABLE "DayOff" (
  "id" SERIAL NOT NULL,
  "studentId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "shiftStart" INTEGER NOT NULL,
  "start" INTEGER NOT NULL,
  "end" INTEGER NOT NULL,
  "location" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DayOff_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DayOff_studentId_date_shiftStart_key" ON "DayOff"("studentId", "date", "shiftStart");
CREATE INDEX "DayOff_date_idx" ON "DayOff"("date");

-- Match the RLS posture of every other table (see 20260426000000_enable_rls).
ALTER TABLE "DayOff" ENABLE ROW LEVEL SECURITY;

-- Tutors already on the public schedule came from the last Publish, which
-- copied their names exactly. Give them their ID now, so nobody has to publish
-- again first. Skips any name that two people share.
UPDATE "Tutor" t
SET "studentId" = s."studentId"
FROM (
  SELECT "name", MIN("studentId") AS "studentId"
  FROM "AvailabilitySubmission"
  WHERE "status" <> 'declined'
    AND "termId" = (SELECT "termId" FROM "Publication" ORDER BY "createdAt" DESC LIMIT 1)
  GROUP BY "name"
  HAVING COUNT(*) = 1
) s
WHERE t."type" = 'tutor'
  AND t."name" = s."name"
  AND (SELECT COUNT(*) FROM "Tutor" o WHERE o."type" = 'tutor' AND o."name" = t."name") = 1;
