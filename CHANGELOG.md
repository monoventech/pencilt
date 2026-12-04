# Changelog

All notable changes to Pencilt are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Before 1.0, a minor version such as 0.3.0 can contain breaking changes, and each one is marked **Breaking**.

pencilt.com/changelog shows the same releases in shorter form, from the files in `apps/website/src/content/changelog`.

## [Unreleased]

### Added

- Version history. Pencilt keeps a copy of each note at most every 10 minutes while you write, up to the last 100. Open it from the note's menu or the command palette and restore any copy; the text it replaces is kept as a copy too. In the desktop and phone apps, the copies live in a hidden `.pencilt-history` folder inside your notes folder.
- Your own papers. In Appearance settings, start from one of the four papers and change its name, reading type, line spacing, paragraph style, and page, text and accent colours for light and dark. Your papers work everywhere the built-in ones do, including PDF, HTML and image exports.
- Books. Export a whole folder as one PDF, EPUB or web page from the folder's menu. Each note becomes a chapter, in title order, after a title page and a contents page.
- EPUB export for single notes, for Apple Books, Kobo and other e-readers.
- A choice of PDF margins, Narrow, Normal or Wide, in Files settings.

### Changed

- Pencilt is open source under the MIT License, and its code is on GitHub.
- The Files and sync tab in Settings is now called Files. Its Sync section, which said sync was coming, is gone, because Pencilt won't have its own sync service.

### Fixed

- On the desktop, web and email links in notes and in About settings now open in your browser or mail app. Before, clicking them did nothing.
- In the web app, opening Pencilt while an older version was open in another tab showed a blank screen. Now it asks you to close that tab, and your notes open as soon as you do. From this version on, an open Pencilt tab saves your work and reloads itself when a newer version in another tab needs to change how your notes are stored.

## 0.3.0 - 2026-11-18

A new look and a calmer window, with one note and three ways to see it.

### Added

- Write, Split and Read views. Write keeps markdown marks visible and hangs them in the left margin, so the text keeps a clean edge. Read sets the note like a book, with an "On this page" outline.
- A command palette (⌘P, or Ctrl+P on Windows and Linux) that runs every command and finds any note.
- A Settings page with Appearance, Writing, Files, Shortcuts and About tabs. Changes apply straight away.
- Light and dark colours for every paper, and a window theme that can match your system.
- Line length (narrow, book or wide), with a live preview in Appearance settings.
- A layout for phone-sized screens, with a row of markdown keys for headings, bold, italic, lists, tasks and links.
- In the web app, a download of all your notes as .md files in one zip, from Settings.

### Changed

- **Breaking:** on the desktop, notes are plain .md files in a folder you choose, ~/Documents/Pencilt by default. The notes and folders you had in 0.2 are copied into it the first time 0.3.0 opens. If the copy fails, Pencilt tries again at the next launch.
- **Breaking:** the view shortcuts are now ⌘⌥1, ⌘⌥2 and ⌘⌥3 (Ctrl+Alt+1, 2 and 3 on Windows and Linux), and custom shortcuts from 0.2 go back to the defaults.
- A new design, logo and app icon, also used on the Windows installers and the macOS disk image. Newsreader is the reading font, JetBrains Mono is the writing font, and there are 21 fonts to choose from.
- Papers set the reading view as well as exports. PDF, HTML and image exports use the paper you read on, and Markdown export saves the .md file unchanged.
- The formatting toolbar appears when you select text. You can turn it off in Writing settings.
- The library lists notes with an excerpt, most recently edited first, and folders alphabetically. Drag a note onto a folder to move it.
- On macOS the window has no title bar, and the window buttons sit inside the window.
- On Windows, Pencilt installs from a setup .exe. This release has no .msi.

### Removed

- **Breaking:** the colour themes. Papers replace them, and light and dark are now the window theme. Solarized, Nord and Dracula are gone.
- **Breaking:** tabs. Pencilt shows one note at a time; use the library or the command palette to switch notes.
- Opening a folder in a new window. Pencilt works with one folder at a time; switch folders in Settings, under Files.
- Favourites, emoji icons on notes and folders, and dragging notes into your own order.

## 0.2.6 - 2026-04-28

### Changed

- Code highlighting loads in the background, so the editor opens sooner.
- Clearer icons on the write and read buttons in the toolbar.

## 0.2.5 - 2026-04-27

### Changed

- Internal clean-up only. Nothing changes in how Pencilt works.

## 0.2.4 - 2026-04-27

### Added

- Four paper themes, Editorial, Technical, Minimal and Manuscript, that set how a note looks when you export it to PDF or HTML.

## 0.2.3 - 2026-03-10

### Added

- Pencilt remembers your open notes, your view and whether the sidebar was showing, and brings them back the next time you open it.

## 0.2.2 - 2026-02-20

### Fixed

- Small stability fixes.

## 0.2.1 - 2026-02-20

### Changed

- PDF export uses a new engine, html-to-pdfmake, so fonts embed properly and page layouts hold together.

## 0.1.1 - 2026-02-13

### Added

- The first release: a markdown editor with split preview, five built-in themes, 15+ fonts, PDF and HTML export, and desktop apps for macOS, Windows and Linux.

Versions 0.1.2 to 0.1.17 followed between 13 and 16 February 2026 with small fixes.

[Unreleased]: https://github.com/monoventech/pencilt/commits/main
