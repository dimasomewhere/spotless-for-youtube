<p align="center"><img src="extension/128.png" alt="" width="96"></p>

<h1 align="center">Spotless for YouTube</h1>

<p align="center"><b>Hide any button or block you don't like. Fit more videos on the screen.</b></p>

<p align="center"><a href="https://github.com/dimasomewhere/spotless-for-youtube/releases/latest"><b>Download</b></a> &nbsp;·&nbsp; <b>English</b> &nbsp;·&nbsp; <a href="README.ru.md">Русский</a></p>

Spotless is a Chrome extension that removes the clutter from YouTube and uses the free space for more videos.

## Before / After

### Home page

<img src="docs/images/before-after-home-en.jpg" alt="YouTube home page: 4 videos on screen before, 12 after" width="100%">

### Watch page

<img src="docs/images/before-after-watch-en.jpg" alt="YouTube watch page: 5 recommendations on screen before, 10 after" width="100%">

### Channel page

<img src="docs/images/before-after-channel-en.jpg" alt="YouTube channel page before and after: the banner includes the channel details, videos are larger" width="100%">

<sub>1920 × 1080 window. "Before" is the standard YouTube layout. On the home and watch pages it shows the same videos for a fair comparison, and Shorts are blurred on purpose. The channel trailer stays by default. You can hide it with <b>Select elements</b>, as in the picture.</sub>

## Features

- **Hide anything.** Click a button, icon, card or a whole block, and it is gone. The empty space collapses.
- **4-column home feed.** No side menu. History, Watch later and Subscriptions move under the search box.
- **Two-column recommendations.** Twice as many videos next to the player.
- **Wide channel pages.** The banner includes the channel details, tabs become buttons, and videos fill four columns.
- **No Shorts.** They disappear from the home page, search, subscriptions and channels.
- **No topic bar.** The row of filters above the feed is hidden.
- **Single-line titles.** Hover over a card to read a long title in full.
- **Easy to undo.** Restore one element or all of them from the menu.

Hiding elements works on other websites too.

<p align="center"><img src="docs/images/menu-en.png" alt="Spotless menu" width="374"></p>

## Install

1. Download the ZIP from the [latest release](https://github.com/dimasomewhere/spotless-for-youtube/releases/latest) and unpack it to a permanent folder.
2. Open `chrome://extensions/` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `Spotless` folder.
4. Refresh the tabs that are already open.

To update, replace the files in the same folder, click the reload arrow on the Spotless card and refresh your tabs.

## Hide an element

1. Open Spotless and click **Select elements**.
2. Click everything you want to remove. Click again to deselect.
3. Press **Enter** to hide or **Esc** to cancel.

<img src="docs/images/picker-en.png" alt="Selecting the Subscribe button" width="100%">

If the wrong part is selected, use **↑ Parent** and **↓ Inner** to change the selection.

## Language

The menu is in English by default. Choose **Русский** in the top-right corner to switch.

## Privacy

- Your settings and rules stay in Chrome on your device.
- There is no analytics and no account.
- The only extra requests go to `i.ytimg.com`, YouTube's own image server, for sharper covers in the two-column view.
- Access to all websites is needed so that hidden elements stay hidden after a page reloads. You can limit it in the extension's settings in Chrome.

## Limitations

- Parts inside embedded frames and images can't be selected separately.
- If a website changes its layout, a rule may stop working. Restore the element and select it again.
- Extensions don't work on Chrome's own pages or in the Chrome Web Store.

## License

Spotless is open source under the [MIT License](LICENSE). Use, change, share and sell it freely, just keep the copyright notice.

---

<sub>Spotless is an independent project. It is not affiliated with YouTube or Google.</sub>
