-- Add type column to audit_logs table
ALTER TABLE audit_logs 
ADD COLUMN IF NOT EXISTS type VARCHAR(20) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error'));

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_type ON audit_logs(type);
