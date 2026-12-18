# I am Greg

A 3D game about being a guinea pig. Play it on a phone or a computer.

Everything the game needs is in `public/`. It's a static site: no build step and no server code. Firebase Hosting serves it, and on a phone you can "Add to Home Screen" to get it like an app.

## Run it on your computer

```bash
python3 -m http.server 8080 -d public
```

Then open http://localhost:8080.

## One-time Firebase setup (free Spark plan, no card needed)

1. Go to https://console.firebase.google.com, click **Create a project**, name it `i-am-greg` (Analytics can be turned off). Stay on the free **Spark** plan.
2. Note the **Project ID** it shows (something like `i-am-greg-1a2b3`) and put it in `.firebaserc` in place of `REPLACE-WITH-YOUR-PROJECT-ID`.
3. Give GitHub permission to deploy:
   - **If you have Node.js on your computer** (easiest): clone this repo, then run `npx firebase-tools login` followed by `npx firebase-tools init hosting:github`. Pick this repo, say **no** to a build script, and **no** to overwriting `public/index.html`. It creates the deploy key and stores it in GitHub for you. Rename the secret it makes to `FIREBASE_SERVICE_ACCOUNT`, or edit `.github/workflows/deploy.yml` to use the name it picked.
   - **Without Node**: open https://console.cloud.google.com/iam-admin/serviceaccounts, select your project, click **Create service account**, name it `github-deploy`, and grant it the roles **Firebase Hosting Admin**, **API Keys Viewer** and **Service Usage Consumer**. Open the new account, go to **Keys → Add key → JSON**, and a file downloads. In GitHub open this repo's **Settings → Secrets and variables → Actions → New repository secret**, name it `FIREBASE_SERVICE_ACCOUNT`, and paste in the whole file's contents. Then delete the file from your Downloads.

After that, every push to `main` goes live at `https://<project-id>.web.app`, and every pull request gets its own preview link.
