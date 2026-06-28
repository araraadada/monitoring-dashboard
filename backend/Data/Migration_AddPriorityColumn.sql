-- Migration: Add Priority column to TaskLog table
-- Date: 2026-05-03
-- Description: Adds Priority field (P0/P1/P2) to support task prioritization

ALTER TABLE TaskLog
ADD Priority NVARCHAR(10) NULL;

-- Add check constraint to ensure only valid priority values
ALTER TABLE TaskLog
ADD CONSTRAINT CK_TaskLog_Priority CHECK (Priority IS NULL OR Priority IN ('P0', 'P1', 'P2'));

-- Optional: Set default priority for existing tasks
-- UPDATE TaskLog SET Priority = 'P1' WHERE Priority IS NULL;
