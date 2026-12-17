# Set up a site for your troop or pack

Each unit gets its own copy of this project, its own database, and its own web address. This copy does not include members, photos, events, or news.

When the site first opens, it asks for the unit name, city and state, colors, meeting place, leader, and the first admin's email and password. The home page is a plain colored banner until a leader adds photos. The password is saved for that admin and is not emailed.

## 1. Create your own GitHub copy

On the original repository page in GitHub:

1. Open **Settings**.
2. Check **Template repository**.
3. The other unit opens the repository and clicks **Use this template**, then **Create a new repository**.

A fork works too. Use a private repository if you do not want the code public. The production database is never in Git.

## 2. Create the database on Neon

1. Create a free account at [https://neon.tech](https://neon.tech).
2. Create a project. Pick a region near the unit.
3. Open **Connection details** and copy the **pooled** connection string.
4. That string is `DATABASE_URL`.

## 3. Put the project on your computer once

You need [Node.js 18 or newer](https://nodejs.org/).

```bash
git clone <your-new-repo-url>
cd <your-repo-folder>
npm install
cp .env.example .env
```

On Windows PowerShell, copy the example with:

```powershell
Copy-Item .env.example .env
```

Edit `.env`:

- Paste the Neon string into `DATABASE_URL`.
- Set `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to `http://localhost:3000` for now. You will change both to the real `https://` address after the domain is ready.
- Set `NEXTAUTH_SECRET` and `CRON_SECRET` to long random strings. This creates one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Run that twice so the two secrets are different.

- Leave `SETUP_REQUIRED` as `true`.
- Set `UNIT_TIMEZONE` to the unit's timezone, such as `America/Chicago`.

Create the tables:

```bash
npx prisma db push
```

Do **not** expect `npm run db:seed` to add people or photos. That command does not load sample data. The first admin is created on the setup page.

`npx prisma db push` is the command this project uses to create the database. Use a new empty database for each unit.

## 4. Deploy on Vercel

1. Create an account at [https://vercel.com](https://vercel.com) and import the GitHub repository.
2. Framework preset: **Next.js**. Leave the build command as the default.
3. Before the first deploy, open **Environment Variables** and add every name from `.env.example`.
4. Set `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to the Vercel address first, for example `https://your-project.vercel.app`. Update both again after the custom domain works.
5. Keep `SETUP_REQUIRED` as `true` for this new project.
6. Deploy.

The Vercel project also runs two scheduled jobs from `vercel.json`: a daily reminder and a monthly cleanup. They use `CRON_SECRET`.

## 5. Store photos in Vercel Blob

1. In the Vercel project, open **Storage**.
2. Create a **Blob** store and connect it to this project.
3. Vercel adds `BLOB_READ_WRITE_TOKEN`. Redeploy if it asks you to.

Hero photos, news photos, Eagle photos, and uploaded documents use this store. Without the token, those uploads fail.

## 6. Send email with Resend

1. Create an account at [https://resend.com](https://resend.com).
2. Add the unit's domain and enter the DNS records Resend shows you. If the domain is on Cloudflare, add those records there.
3. Create an API key. That is `RESEND_API_KEY`.
4. Set `EMAIL_FROM` to an address on that domain, such as `noreply@yourdomain.org`.
5. Leave `EMAIL_FROM_NAME` blank if the site name (for example `Troop 145`) should be the name people see. Set it only when you want a different sender name.

Invites, password resets, event notices, and news notices use Resend. You can finish the setup page before email works. Sign-in uses the password you typed. Mail has to work before you invite families.

## 7. Point the domain through Cloudflare

1. Add the domain to Cloudflare, or use the Cloudflare account that already holds it.
2. In the Vercel project, open **Settings → Domains** and add the domain, such as `www.troop145.org`.
3. Vercel shows the DNS records to create. Add those in Cloudflare.
4. Start with the Cloudflare proxy turned off (the cloud icon is grey, "DNS only"). Vercel can issue the certificate that way.
5. After the site loads over `https://`, you can turn the proxy on if you want. If the browser shows a certificate or redirect error, switch the records back to DNS only.
6. Set `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` to that exact `https://` address, with no slash at the end, and redeploy.

## 8. Optional payments and Slack

- `NEXT_PUBLIC_VENMO_USERNAME` is the Venmo username without `@`. The site links to Venmo. It does not take card payments.
- `SLACK_INVITE_URL` is your own Slack workspace's admin invite page. Leave it blank if the unit does not use Slack. Do not point it at another troop's workspace.

## 9. Finish setup in the browser

Open the site. It should show **Set up your unit**.

Fill in:

- Troop or Pack, and the unit number
- City, state, and a short tagline
- One accent color
- When and where you meet
- Leader title and name, charter organization, and council
- The first admin's name, email, and a password they choose

Submit, then sign in with that email and password. The admin can change the public details later under **Site settings** in the admin menu.

After setup is complete, the wizard stays closed even if `SETUP_REQUIRED` is still true. You can set that variable to `false` and redeploy if you want the setup page to stay closed.

If the form says the database already has member accounts, that database is not empty. Use a new Neon database before trying again.
