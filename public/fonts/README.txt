Medikon Med Center — custom font

Put the clinic's .ttf font file here with the name:

  custom-font.ttf

The app loads it as the "MedikonCustomFont" family and uses it for
headings, body text, cards, badges and buttons.

You can also upload the .ttf file in the admin portal:
Boshqaruv paneli → Media va 3D → Brend shrifti (.ttf)

That upload is applied in the browser with the FontFace API and is
kept in local storage, so it works without a rebuild.
