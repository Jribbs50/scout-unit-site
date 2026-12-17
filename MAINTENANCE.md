# Maintenance Tasks

## Audit Log Cleanup

Audit logs are automatically cleaned up to maintain a **6-month (180 days) retention policy**. Logs older than 6 months are permanently deleted.

### Automatic Cleanup (Recommended)

#### Vercel Deployment
If deployed to Vercel, the cleanup runs automatically every **Sunday at 2:00 AM** (configured in `vercel.json`).

#### Other Hosting
Set up a cron job to call the cleanup endpoint:

```bash
# Every Sunday at 2 AM
0 2 * * 0 curl -X POST https://your-domain.com/api/maintenance/cleanup-audit-logs \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

### Manual Cleanup

#### Option 1: Run Script
```bash
npm run cleanup:audit-logs
# or
npx tsx scripts/cleanup-old-audit-logs.ts
```

#### Option 2: Call API Endpoint
```bash
# Check status (see what would be deleted)
curl https://your-domain.com/api/maintenance/cleanup-audit-logs \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Execute cleanup
curl -X POST https://your-domain.com/api/maintenance/cleanup-audit-logs \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

### Security

**Required:** Add to your `.env` file:
```env
# Required: Secret token for cron endpoint security
CRON_SECRET=your-random-secret-token-here
```

The API endpoint requires the authorization header:
```
Authorization: Bearer YOUR_CRON_SECRET
```

**Important:** The cleanup endpoint will fail if `CRON_SECRET` is not set. This prevents unauthorized deletion of audit logs.

### Configuration

To change the retention period, edit both files:
- `scripts/cleanup-old-audit-logs.ts` - Line 8: `const RETENTION_DAYS = 180`
- `app/api/maintenance/cleanup-audit-logs/route.ts` - Line 10: `const RETENTION_DAYS = 180`

### What Gets Deleted

- ✅ Audit logs older than 6 months (180 days)
- ❌ Recent logs (last 6 months) are kept
- ✅ All action types are subject to retention policy
- ❌ No other data is affected

### Monitoring

The cleanup logs to the console:
- Number of logs deleted
- Cutoff date used
- Remaining log count

Check your application logs after cleanup runs to verify it's working correctly.
