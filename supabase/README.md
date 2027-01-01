# Setting up the cloud save

Done once by the project owner, about half an hour. Everything here is free. The design is in [DEVELOPMENT_PLAN.md](../DEVELOPMENT_PLAN.md), "Cloud save". Menu names checked on 02/01/2027; both sites move things around now and then.

| File | What it is |
|---|---|
| [setup.sql](setup.sql) | The table `saves`, who may do what, "delete my account". Safe to run again |
| [check.sql](check.sql) | Proves on the real project that one player cannot reach the save of another. Leaves nothing behind |

**What may be shared.** The project address and the **publishable key** (`sb_publishable_...`) end up inside the public page, so they are no secret. Never put these in the repository, a chat or a screenshot: the database password, the **secret key** (`sb_secret_...`), the Google **client secret**.

## 1. Supabase project

1. Sign in at [supabase.com/dashboard](https://supabase.com/dashboard) and create a project. Plan: Free. Region: Southeast Asia (Singapore).
2. Let it generate the database password and keep it in your password manager. The game never needs it.
3. If it asks about the Data API, leave it **on**: the game talks to the database through it. Exposing new tables automatically can stay off, `setup.sql` opens exactly what is needed.

## 2. Table and rules

1. Open **SQL Editor**, paste all of [setup.sql](setup.sql), press **Run**. It may warn about a destructive operation: that is `drop policy`, which only makes the file safe to run twice.
2. New query, paste all of [check.sql](check.sql), **Run**. Every line must say `ok`. If one says `WRONG`, stop here and send the whole result.

## 3. Google sign-in

First copy the **callback URL** from Supabase: **Authentication > Sign In / Providers > Google**. It looks like `https://xxxx.supabase.co/auth/v1/callback`. Leave that tab open.

In [Google Cloud](https://console.cloud.google.com/auth/overview):

1. Create a project, then start the Google Auth Platform. App name: `j Duel Zone`. Audience: **External**. The support email can be shown to players, so use an address you do not mind them seeing.
2. **Data Access**: only `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. Nothing else: any other permission brings limits and a review by Google.
3. **Clients > Create client**. Type: **Web application**.
   - Authorized JavaScript origins: `https://saidan00.github.io`
   - Authorized redirect URIs: the callback URL from Supabase
4. Copy the Client ID and the Client Secret **straight into the Supabase tab** from before, switch Google on, save.

Do not upload a logo: it starts a review.

Leave the publishing status at **Testing** for now. With only these three permissions, people who are not on the list of test users [can sign in as well](https://support.google.com/cloud/answer/15549945). Before the release, press **Publish app**; Google then wants a link to [a home page and a privacy policy](https://support.google.com/cloud/answer/15549049), which come with step L4.

## 4. Where players come back to

**Authentication > URL Configuration**

- Site URL: `https://saidan00.github.io/j-punching-bag/`
- Redirect URLs: the same address, and for trying it at home `http://localhost:5180/**` and `http://localhost:5181/**`

## 5. Only Google

**Authentication > Sign In / Providers**

- Switch the **Email** provider off.
- **Allow anonymous sign-ins**: off.
- **Allow new users to sign up**: leave it **on**, otherwise nobody new can come in through Google either.

## 6. Hand over

Press **Connect** at the top of the project, or open **Settings > API Keys**, and pass on two things:

- the project address, `https://xxxx.supabase.co`
- the publishable key, `sb_publishable_...`

A long key starting with `eyJ` is the old kind: take the one named publishable.

## Good to know

- A free project that is hardly used for a week is paused, after an email. The game goes on with the local save. Turn it back on in the dashboard.
- After a change to the SQL files run `node tests/cloud-sql.mjs`, then both files again in the SQL Editor.
