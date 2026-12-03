# Shroom Buddies for Google Play

This branch (`android`) holds only the Android wrapper. The app itself is the web app on `main`.

- `make-project.js` makes the Android project with Google's Bubblewrap (a Trusted Web Activity: the Play app opens the live web app full screen).
- The workflow `.github/workflows/android.yml` on **main** builds it: run it from the Actions tab, or change `android-build.txt` on main. It saves an unsigned `out/app-release-unsigned.aab` to this branch.
- The bundle is signed with the upload key (kept privately by the owner, never in this repo) before uploading to Google Play.
- Updates to the web app go live in the Play app straight away. A new Play upload is only needed to change the icon, name or Android settings: raise `VERSION_CODE` in `make-project.js` first.
