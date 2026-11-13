# Fitting Room

A proof-of-concept web app, branded "the fitting room", that finds clothing stores in predefined Bali areas and shows a person wearing clothes from one specific store, rendered by AI on their own photo.

## Language

### Places

**Area**:
A predefined neighbourhood the app discovers Stores in. Currently Canggu, Pererenan and Seseh in Bali.
_Avoid_: Region, location, zone, city

**Store**:
A physical shop inside an Area that sells women's or unisex clothing and has a Website, discovered automatically rather than entered by hand. The Website is what marks it as a real brand or boutique rather than a stall. Two shops of the same label are two separate Stores, each with its own Catalog. Menswear-only and kidswear-only shops are not Stores.
_Avoid_: Shop, boutique, place

**Website**:
A Store's own site, on its own domain or on a shop platform such as Shopify, Wix or Squarespace. Social profiles, link-in-bio pages, chat links and marketplace listings are not Websites, though a link-in-bio page that leads to one is followed.
_Avoid_: Homepage, link, online presence

**Vibe Tags**:
Two short AI-written tags that describe a Store's style at a glance: one about shape or fabric, one about colour or mood.
_Avoid_: Labels, categories, keywords, style tags

### People

**User**:
A person with an account who uploads their photo, keeps Favorites and generates try-ons. Accounts exist only so a small group of testers can each keep their own data.
_Avoid_: Customer, tester, member, profile

**Admin**:
A User who can change which AI model handles each job and has no daily Look limit. Every other User gets 30 Looks a day.
_Avoid_: Owner, superuser, staff, role "user"

**Invite List**:
The email addresses allowed to become Users. Anyone else who signs in is turned away.
_Avoid_: Allowlist, whitelist, beta list

**Base Photo**:
The User's full-height, front-facing photo that every Look is built from. A User has one Base Photo at a time; replacing it does not change existing Looks. A Base Photo that appears to show someone under 18 never receives swimwear.
_Avoid_: Selfie, avatar, body photo, user photo, profile picture

**Favorites**:
The Stores a User has saved with the heart.
_Avoid_: To-go list, wishlist, saved stores, bookmarks

### Catalog

**Catalog**:
The set of womenswear and unisex clothing images for a Store that the app trusts enough to use in try-ons. Its quality is the core of the product.
_Avoid_: Inventory, collection, products, gallery

**Catalog Source**:
Where a Catalog's images come from: the Store's own website, or the Store's Google Maps photos.
_Avoid_: Feed, origin, provider

**Garment**:
A Catalog entry showing one clothing item, with exactly one category: top, bottom, dress, one-piece, set, outerwear or swimwear. Bags, jewellery, hats, shoes, lingerie and kidswear are never Garments.
_Avoid_: Product, item, piece, clothes

**Outfit Shot**:
A Catalog entry showing a complete look worn by a person or mannequin, used as a whole rather than split into Garments.
_Avoid_: Lookbook photo, look, styled shot

### Try-on

**Outfit**:
The selection of Catalog entries a single Look is built from: one Outfit Shot, or one dress, one-piece, set or swimwear Garment, or a top plus a bottom, optionally with outerwear. All entries come from one Store.
_Avoid_: Combo, style, selection

**Stylist**:
The AI that picks the next Outfit from a Store's Catalog so it looks coherent and is not one the User already got from that Store.
_Avoid_: Randomizer, recommender, picker

**Look**:
An AI image of the User, built from their original photo, wearing one Outfit from one Store. Every Look is kept automatically in the User's Looks (the "Past Looks" tab) until they delete it. Every Look starts from the current Base Photo, never from an earlier Look.
_Avoid_: Style, variation, generation, render, try-on result, history item. Exception, by owner choice (2026-11-10, buttons reworked 2026-11-13): the refresh button under the Mirror is labelled "Try another style" for screen readers. Everywhere else, including code, it is a Look.

**Look check**:
An AI check of each fresh Look before the User sees it: it must show the woman from her Base Photo, wearing the Outfit. A Look that fails counts as a failed attempt and is retried.

**Mirror**:
The large full-height image at the top of the app. It shows a placeholder model until the User has a photo, then the User's photo, then whichever Look they are currently trying on.
_Avoid_: Hero, preview, canvas

**Try-on Ready**:
A Store whose Catalog holds at least three entries. Only Try-on Ready Stores offer try-ons; other Stores are still listed and can be added to Favorites.
_Avoid_: Active, enabled, supported
