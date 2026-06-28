-- Migration: Add Progress column to TaskLog table
-- Run this on existing databases to add the Progress field

ALTER TABLE TaskLog ADD Progress INT NOT NULL DEFAULT 0;
