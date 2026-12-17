# Using the site

Sign in with the admin account from setup. Leaders use the admin tools. Families use the member portal for RSVPs, documents, and their own contact details.

The public site name, color, meeting facts, and leader come from **Site settings**. Photos, events, and news are added separately, so a new site starts with a colored banner and empty lists.

## Change the name, color, or meeting info

1. Sign in as the first admin.
2. Open **Site settings** in the admin section of the menu.
3. Update the unit, the accent color, the meeting block, or the leader, then save.

The color you pick becomes the accent across the site. `#16a34a` is the original green. Pack sites hide the Eagle Scouts page and say Pack instead of Troop. The member tools still say scout.

## Add homepage photos

Until a photo is saved, the home page is a colored banner with the unit name.

1. Sign in as a leader.
2. Open the public home page.
3. Use **Manage hero images** on that page.
4. Upload a picture, add a short description, and save it.

Those pictures rotate behind the welcome text. News articles and Eagle Scout profiles have their own photo upload on their forms. Uploads go to the Vercel Blob store from [SETUP.md](SETUP.md). If an upload fails, check that `BLOB_READ_WRITE_TOKEN` is set and redeploy.

## Create an event

1. Open **Manage Events**.
2. Choose **New Event**.
3. Enter the title, date, place, description, who can see it, and the cost if there is one.
4. Save.

Public events show on the home page and the calendar. Members RSVP from **Events** in the portal. If people are subscribed to event email, they are notified when the event is created. Each member turns that on or off under **My Family**.

A member can subscribe their phone or computer calendar from the member events page. The feed uses `UNIT_TIMEZONE`.

## Publish a news article

1. Open **Manage News**.
2. Choose **New Post**. Enter a title, category, and body.
3. Add a photo if you have one.
4. Publish.

The article appears on **News**. Subscribed members get an email.

## Invite a family

1. Open **Manage Roster**. This list is for admin leaders.
2. Use **Invite Parent** and enter the parent's name and email.
3. They receive a link to choose a password, if Resend is set up. You can also copy the invite link from the roster if you need to send it yourself.
4. After the parent joins, invite or add the scouts in that family from the same roster.

The first admin does not need an invite. Everyone else should get their own login. Do not share the admin password.

## Eagle Scouts

Troops only. Packs do not show this page.

1. Open **Eagle Scouts** while signed in as a leader.
2. Add the scout's name, year, and photo.

## Documents

1. Open **Manage Docs**.
2. Add a file upload or a link to a form the unit already hosts.

The member **Documents** page lists them. Do not upload completed medical forms. Blank forms only.

## Payments

The site does not charge cards. Set `NEXT_PUBLIC_VENMO_USERNAME` to the unit's Venmo name, then redeploy. Families paying for an event see that Venmo link.

## Before setup is finished

The site stays on the setup page until the unit details and first admin are saved. There are no sample members and no photos until a leader adds them.
