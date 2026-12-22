# Athina’s POS

[Open the register](https://markyyy-lolz.github.io/athinas-pos/)

Practice mode resets on reload. Use fictitious customers only. Staff sign in → First time? Activate login → set a unique password for the approved email → verify the email → sign in. Reloading ends your session.

The live register uses Firebase Authentication and Cloud Firestore in Singapore. Access is controlled in the Firebase console. The public client does not grant access to customer records. Deploy your own Firebase project and owner-only rules before using a fork.

Choose sizes, toppings and flavors on the Register tab. Enable Buldak or Pancit Canton under Menu only after setting prices. Loyalty supports printed cards and scanners that type an ID followed by Enter. Settings lets you switch between points and stamps. A free drink covers the base price only.

Confirm electronic payments independently before completing a sale. Keep JSON exports private. Opening index.html from disk instead uses a separate browser-only register with no cloud sync.
