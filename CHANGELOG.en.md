Change Log
==========

1.4.6 - 2026-12-10
-------------------------------------------------------------------------------
- Fix: Partially transparent colors are no longer mistaken for opaque theme colors.
- Improvement: Regions marked as headers or footers use the corresponding HTML elements. The wp_body_open hook is supported.
- Note: PS Toolkit can place header and footer content in the wrong element when other plugins also output header or footer elements.

1.4.5 - 2026-12-07
-------------------------------------------------------------------------------
- Fix: Exported icon presets reload in the Theme Builder.

1.4.4 - 2026-12-06
-------------------------------------------------------------------------------
- Fix: New icon presets show their default colors in the settings; saved icon colors also apply on the frontend.
- Fix: When dragging elements and groups from the sidebar, snapping uses the destination grid so the available width is used correctly.

1.4.3 - 2026-12-05
-------------------------------------------------------------------------------
- Fix: The existing group action appears directly on the selection again instead of an additional group toolbar.
- Improvement: Shift-click adds or removes individual elements; Shift-drag starts a selection marquee directly on images and buttons.
- Improvement: The marquee selects elements by their center and ignores existing groups. The group action explains actual group overlaps or gaps.
- Fix: Elements within a grid area can be grouped without including neighboring groups or moving elements during selection.
- New: The Grouping button next to the responsive controls enables selection by tapping and dragging; dragging near the screen edge scrolls automatically.

1.4.2 - 2026-12-05
-------------------------------------------------------------------------------
- New: Save global groups with custom or sequential names and reuse them from the Groups tab. Linked instances update together; Unlink creates an independent local copy.
- New: Shared management for global groups, regions, and lightboxes under Theme Settings → Miscellaneous. Renaming retains links; removing a template leaves local copies and prevents older layouts from restoring it.
- Improvement: Shift-click grouping with clear selection and preserved module order. Duplicate Group retains content, presets, and grid arrangement with independent IDs and the correct width; Done is keyboard-accessible.
- Improvement: Clear group tooltips identify link status and source names, with distinct action icons and aligned sidebar buttons. Only the naming dialog is compact; the management overview retains its three columns.
- Improvement: More reliable dragging into groups, free columns, and new rows, with larger snap zones and accurate drop previews. Small differences between neighboring top edges and heights align to the grid without shrinking content.
- Improvement: Three grid modes—simple, technical, and off—with rows, column edges, and element frames. Alt + G and the context menu remain reliable across sidebar, region, and breakpoint changes.
- Fix: Saving and theme export preserve nested groups, order, and element identities. Preview caches and internal drag templates no longer cause false group conflicts; genuine save errors are reported and release the editor.
- Fix: Global theme CSS correctly targets groups, regions, and individual elements in the editor. The CSS selector picker is more compact.
- Improvement (Login): Consistent editor and frontend styling, clearer spacing, and keyboard focus. Settings apply only to the selected form part; typography, labels, and switching between dropdown and inline forms work reliably.
- Improvement (Community): Real members, groups, and activity replace Builder sample cards, with immediate count and preset previews and correct symbols. Links and forms remain inactive while designing.
- Fix: Local plugin icons also load in the Theme Builder; Community and event elements retain settings after export. The password-strength library no longer causes an AMD loading conflict during editor startup.

1.4.1 - 2026-12-04
-------------------------------------------------------------------------------
- Fix: Quotes and special characters in editor field values are preserved when reopening settings.
- New: Registered plugin elements load when the editor starts and can use the Plugins tab, custom CSS selectors, and type labels.
- Improvement: Unavailable plugin elements retain their settings and display an editor notice instead of cached content.
- New: An icon element can be placed on the grid and provides icon selection, settings, and presets.
- Fix: The icon picker immediately previews changes and more clearly marks the selected icon.
- Fix: The icon list in the sidebar can again be scrolled with the mouse wheel.
- Fix: New code elements start at a grid-aligned width. Iframes and video surfaces no longer intercept dragging in the editor.
- Improvement: The text editor's icon picker provides all icons from the bundled local icon font. They remain available with custom icon fonts, and text icons have a selector in the CSS editor.

1.4.0 - 2026-12-03
-------------------------------------------------------------------------------
- New: Create and name widget areas under Appearance → Widgets; the widget-area element provides selection, settings, presets, and matching CSS selectors.
- Fix: A default widget area prevents the classic widget screen's JavaScript error with Upfront themes.
- Improvement: The code-editor toolbar is more compact; file and font actions sit beside the color picker, and CodePen actions are grouped in a menu.
- Fix: Social email profiles use `mailto:` links; WhatsApp has a matching icon and displays correctly for profile links.
- Fix: Video and community-card presets compile correctly in the editor and apply in both editor and frontend; the video preset is labeled “Video”.
- Fix: The editor uses a region's actual content width for grid and drop calculations, improving element placement.

1.3.9 - 2026-12-03
-------------------------------------------------------------------------------
- New: The map element and region backgrounds use MapLibre with OpenFreeMap, Geoapify, or MapTiler instead of Google Maps. OpenFreeMap requires no key; address search is available with a Geoapify or MapTiler key.
- New: The video element prioritizes media-library videos, with upload and an optional fullscreen overlay; Vimeo and YouTube are available as external sources with URL validation and optional consent.
- Improvement: The social element highlights Fediverse services such as Mastodon, PeerTube, and Pixelfed; Mastodon sharing uses a configurable HTTPS instance.
- New: A local community card with custom links replaces the Facebook Like Box, including in existing saved elements.
- Improvement: Video, social, and community cards provide presets in the Appearance tab and additional selectors for custom CSS.
- Fix: New navigation menu items are added faster, and the menu structure can again be operated and sorted.
- Fix: Region names, including those of global regions, can again be edited in region settings and saved on confirmation.
- Fix: The CSS editor offers button selectors for normal, hover, and focus states instead of a misleading text-container entry.
- Improvement: New code elements first offer a choice between custom HTML/CSS/JS and third-party code. Ace loads only for custom code editing; files can be loaded, code checked, and theme fonts inserted.
- Fix: The Perfect Scrollbar library registers its RequireJS module ID explicitly, preventing conflicts during parallel editor loading.
- Improvement: A region's content width can be set as a percentage without changing the existing full-width setting of its container or the theme grid.

1.3.8 - 2026-11-15
-------------------------------------------------------------------------------
- Fix: Long site names in the multisite admin-bar menu no longer make pages overflow on small screens.
- Fix: Videos with autoplay enabled start muted so browsers can allow automatic playback; audio can be enabled using the video controls.
- Fix: MediaElement video controls have their own space below the video instead of covering it, while remaining inside the player in fullscreen.
- Fix: MediaElement fullscreen videos fill the available area even with an additional renderer wrapper and remain proportionally centered instead of appearing at the top.

1.3.7 - 2026-11-12
-------------------------------------------------------------------------------
- Improvement: The general settings provide information about the PSOURCE Manager and ways to support PSOURCE open source.
- Fix: Manually changed font colors are saved correctly and retained on the frontend after reloading.
- Fix: Theme images in background sliders remain available on the frontend and in the Builder without automatic import into the media library.

1.3.6 - 2026-10-30
-------------------------------------------------------------------------------
- Fix: Images and captions in post content stay within the content width on mobile and scale proportionally; external image inserts are no longer clipped by their desktop crop containers.
- Fix: The comment textarea and other input fields stay within the form width on mobile; the textarea column count no longer causes page overflow and empty space on the right.
- Fix: The CSS selector list provides a post wrapper and distinguishes the single title wrapper from the H1 title heading; the inspector also highlights the wrapper itself and custom CSS correctly targets it.
- Fix: Slider images are no longer stretched to a minimum of 100 percent width and height; horizontal crop offsets are preserved after editing an image.
- Improvement: Groups use the original preset manager, including the default-preset notice, preset selection, creation, editing, deletion, reset and custom CSS, with existing preset storage and breakpoint-specific selection.
- Fix: Opening a region's CSS editor keeps its settings menu available and allows region editing to finish normally.
- Fix: Post elements no longer display the obsolete Upfront 1.0 preset migration notice, without resetting selected presets or custom CSS.

1.3.5 - 2026-10-29
-------------------------------------------------------------------------------
- Fix: The color picker again saves recently used colors permanently and separately for each active theme; new colors appear immediately in the selection.
- Fix: Duplicate theme-color values are now shown as a single swatch in the color picker.
- Fix: The Upfront Builder guidance assistant keeps the confirmation button and the “do not show again” checkbox side by side within the footer.
- Improvement: The static font catalog includes all 1,775 families available locally on the PSOURCE font server and is updated only by an explicit release command.
- Improvement: The font catalog shows readable family names, categories, and available weights and italic variants while font delivery continues to use the local server IDs.
- Improvement: Fonts used by a theme, including their CSS, are stored in that Child Theme under `fonts/upfront-google-fonts` and served directly from there.
- Improvement: The theme catalog is shipped as a static, versioned catalog with local preview images and German and English descriptions; the dashboard no longer queries GitHub on each visit.

1.3.3 - 2026-09-10
-------------------------------------------------------------------------------
- Fix: The Redactor link dialog preserves generated href attributes and restores escaped link markup as real anchors after saving.
- Fix: Text presets no longer write paragraph typography directly to links; global link and hover presets again determine their color and font.
- Fix: The text element normalizes invalid headings that contain only paragraph content before frontend output.
- Improvement: The link toolbar calculates its width including all margins.

1.3.2 - 2026-09-08
-------------------------------------------------------------------------------
- Fix: Virtual Builder pages can disable the general Upfront autostart so that the Page Editor and Theme Builder are no longer initialized together.
- Fix: Close Upfront and WP Admin reliably receive click handlers when their menu opens, navigate independently again, and retain consistent menu styling.
- Fix: Help & Support uses the Upfront documentation in the editor and provides the Builder with one overridable, context-dependent help link.
- Fix: Resizing slider images sends complete layout and storage context and saves to the correct Builder layout.
- Tests: Editor menu actions, event delegation, and context-dependent help are covered by focused regression tests.

1.3.1 - 2026-09-07
-------------------------------------------------------------------------------
- New: Code elements can be saved as named templates in the active Child Theme, managed in the CodePen style guide, and edited there with a local live preview.
- Improvement: The template editor uses the Ace files already included with the theme and provides HTML, CSS, and JavaScript tabs without loading CDN resources.
- Fix: Switching a local template fully loads HTML, CSS, and JavaScript into their respective editor tabs, and changes update the preview without overwriting content.
- New: Code elements can export HTML, CSS, and JavaScript as a new CodePen and import public Pens back into the three editor tabs.
- Improvement: The Code element editor marks unclosed and incorrectly nested HTML tags directly in Ace and prevents saving invalid markup.

1.3.0 - 2026-09-06
-------------------------------------------------------------------------------
- Fix: Regions accept CSS rules again.
- The Full Width Grid is temporarily disabled because it requires additional integration work.

1.2.9 - 2026-09-05
-------------------------------------------------------------------------------
- New: Regions and their grid contents start at 100 percent width by default; each region can still override its region type and grid width independently.
- Fix: Full-width grids calculate columns from their actual rendered width and are no longer constrained by fixed column or maximum widths in theme settings.
- Fix: Auto-snap, responsive wrappers, and spacers use the same dynamic column width in full-width mode.
- Improvement: Only one accordion panel remains open in element settings, and unsaved field values are retained when switching panels.
- Fix: Left, center, and right alignment correctly positions the burger button and is no longer overridden by editor hover states.
- Improvement: Navigation text uses a readable dark-gray default; the burger menu receives a light default background.
- Fix: Button hover animations use consistent defaults in the editor and delivered theme; legacy easing values and decimal commas are normalized compatibly.
- Fix: Link, color, icon, and formatting panels preserve complete text selections, and confirmed actions apply to the entire selected range.
- Fix: Older malformed text HTML is handled tolerantly without DOMDocument warnings.
- Fix: Image dimensions with non-numeric values such as `auto` no longer cause a TypeError under PHP 8.
- Tests: Dynamic full-width column calculation and its use in the grid editor are covered by a focused regression test.

1.2.8 - 2026-09-04
-------------------------------------------------------------------------------
- New: CodePen styles are again identified solely by their public Pen URL; browser-side result transport avoids blocked direct requests and displays the validated preview locally without third-party warning banners.
- Fix: CodePen imports write colors, fonts, and typography to the active Child Theme’s `settings.php` and synchronize only existing database overrides.
- Fix: The theme palette remains index-stable at exactly ten `ufc0` to `ufc9` slots, preserves duplicate values, and no longer shows additional recently used colors.
- Fix: The Redactor link dialog saves selected text before focus changes, creates the anchor directly, and retains its href when closing and hiding temporary visitor icons.
- Fix: The text color picker formats a selection only once and therefore works reliably again in text-editing mode.
- Fix: Dashboard tools for clearing the Upfront cache and resetting theme defaults again use consistent administrator permissions.
- Fix: Pako registers as a named AMD module and no longer produces a mismatched-anonymous-define error during parallel RequireJS loading.
- Tests: CodePen import, Child Theme persistence, ten theme-color slots, Pako AMD, and Redactor links are covered by focused regression tests.

1.2.7 - 2026-09-04
-------------------------------------------------------------------------------
- Security: HTTPS and same-origin URLs are normalized robustly; local font caches reliably replace obsolete absolute HTTP upload URLs.
- Privacy: The YouTube element strictly validates embeddable player and preview-image URLs and loads only permitted HTTPS resources from YouTube No-Cookie.
- Tests: URL hardening and delayed loading of the YouTube element are covered by PHP and JavaScript tests.
- Modernization: The modern drag, resize, sort, slider, and datepicker adapters use current jQuery APIs and reliably provide drag previews and target outlines.
- Fix: Help & Support remains directly available in the editor menu; older Upfront Builder versions can again load the still-required command-help module.
- Fix: Navigation and Redactor editors trigger blur events compatibly with jQuery 3 and handle empty editor content without type errors; the link box retains selected text, no longer shows an undefined URL, and calculates its full width.
- Fix: Visual hints for lower element spacing accept Backbone event options without stopping the editor with “$el.find is not a function”.
- Improvement: Tabs and accordion panels again have directly accessible plus buttons; the tab button is located outside the tab list in an ARIA-compliant way.

1.2.6 - 2026-09-03
-------------------------------------------------------------------------------
- Modernization: Remaining jQuery UI scripts were removed from the editor boot sequence and replaced with explicitly loaded modern adapters.
- Fix: Datepicker, drag, sort, slider, and resize features are available through direct RequireJS dependencies before their first use.
- Fix: The final region has an accessible vertical resize handle at its top edge; the handle follows newly added and removed regions automatically.
- New: The YouTube element optionally provides its own two-click consent and defers to PS-DSGVO YouTube decisions.
- Privacy: YouTube players use the No-Cookie endpoint; when blocking is active, preview images are also loaded only after consent and a noscript link is offered.

1.2.5 - 2026-09-03
-------------------------------------------------------------------------------
- Fix: RequireJS reliably associates anonymous AMD modules with the requesting script even during parallel loading; Pako and directly used editor dependencies no longer contaminate the module queue.
- Fix: Global theme-color references such as `ufc0` and `ufc1` remain stored and are resolved to their current color values only when CSS is generated for region backgrounds.
- New: Region contents can be explicitly set to 100 percent grid width independently of the region background.
- New: Webfonts are loaded server-side, cached under `wp-content/uploads/upfront-fonts`, and then served exclusively from the same origin with `font-display: swap`.
- Fix: The CSS editor handles Ace content safely as text and no longer fails on `innerText.split` when selectors are inserted.
- Fix: UI sprites work even with an empty `ui` directory in the active theme; first uploads, local image metadata, and controlled storage errors are handled correctly.
- Fix: The `en_US` language catalog is synchronized with current German source strings and fully switches the Builder to English when the website language is English.
- Modernization: Sliders, resizing, and file uploads use `Array.isArray` rather than the removed jQuery `$.isArray` helper.
- Improvement: Switches in region settings are aligned cleanly beneath each other and their labels are displayed consistently to the right.
- Fix: Invalid image-editor CSS values, missing declaration separation, and the text-size-adjust compatibility warning were corrected; outdated IE CSS hacks and dead rules were removed.

1.2.4 - 2026-09-02
-------------------------------------------------------------------------------
- Fix: Virtual Builder pages load `WP_Screen` compatibly in the frontend again and no longer cause a PHP fatal error.
- Fix: WordPress Backbone no longer conflicts with RequireJS during delayed script execution or swaps editor modules.

1.2.3 - 2026-09-02
-------------------------------------------------------------------------------
- New: CodePen style guides contain a versioned Upfront data set and can be checked through their public Pen URL.
- New: The active theme style and an importable CodePen style are compared directly for colors, fonts, and typography.
- New: Verified colors, fonts, and typography can be selected individually and deliberately adopted into the active Upfront theme.
- New: CodePens are displayed as rendered HTML, CSS, and JavaScript previews before import.
- New: A gallery of helpful CodePens adds links to the external collection and submitting custom Pens.

1.2.2 - 2026-09-01
-------------------------------------------------------------------------------
- Fix: Incomplete string escaping or encoding was corrected in several places.
- Fix: Virtual pages injected by plugins into archive queries are again identified as single pages and rendered with their actual content.
- Fix: PS Jobboard expert pages again use the appropriate single layout instead of the generic post list.
- Fix: URL fields in image-link masks retain input focus and target selections display their labels completely.
- Fix: Footers, search fields, and page navigation in selection and media popups are fully displayed again.
- Fix: Active subtabs display their contents immediately when sidebar accordions open.
- Improvement: Color pickers remain fully open, and global regions and lightboxes can be renamed or deleted in the manager.
- Modernization: Search and Social use the central element-settings sidebar; Social uses local modern SVG icons without external widgets or count APIs.

1.2.1 - 2026-08-16
-------------------------------------------------------------------------------
- Fix: Editor scripts are loaded in the frontend only when the Upfront Builder is active.
- Fix: Unnecessary `upfront_data` AJAX calls and resulting 500 errors on ordinary live pages are prevented.
- Fix: Virtual editor pages can load no-build core dependencies without an `editmode` parameter and start in the requested mode.
- Fix: The obsolete WPMUDEV Dashboard fallback for Snapshot no longer causes a PHP fatal error.
- Fix: Input fields in the Add Region dialog can again be reliably focused and used.
- Fix: The Region dialog is above competing overlays and receives pointer events correctly.

1.2.0 - 2026-08-14
-------------------------------------------------------------------------------
- Fix: Virtual pages, for example BuddyPress pages, are rendered correctly again.

1.1.9 - 2026-08-11
-------------------------------------------------------------------------------
- Fix: New menu names can again be entered reliably in the navigation element.
- Fix: Input fields and interactive controls no longer trigger module dragging while editing.
- Fix: The text cursor and focus outline in the new-menu-name field are clearly visible again.

1.1.8 - 2026-08-09
-------------------------------------------------------------------------------
- Fix: The Add Region modal in the Builder is completely clickable again; no blocking overlay remains.
- Fix: The drag/mousedown conflict in the inline modal is resolved, so inputs, radios, and selects can be focused reliably.
- Fix: The input caret in text fields of the Add Region dialog visibly blinks in the correct position again.
- Fix: Text selection in the Add Region dialog is possible again despite `upfront-no-select` rules.

1.1.7 - 2026-08-08
-------------------------------------------------------------------------------
- Fix: Breakpoint preset data accepts arrays and objects and prevents PHP fatal errors.
- Fix: Navigation handles missing breakpoint and preset data without PHP deprecation notices.
- Fix: RequireJS URL paths are processed without `preg_quote` deprecation notices even in root installations.
- Fix: Virtual Builder pages no longer cause a comment-feed warning without a global post.
- Modernization: jQuery Effects Core and Slide were replaced by performant vanilla JavaScript animations that respect reduced-motion preferences.

1.1.6 - 2026-08-07
-------------------------------------------------------------------------------
- Fix: Text selection remains stable while selecting and editing in the editor.
- Fix: Text-color and partial-selection behavior in the editor was revised.
- Fix: Google Maps scripts no longer load without an API key and do not produce NoApiKeys warnings.
- Fix: The theme-image import dialog remembers ignored missing images per layout and does not show them again.
- Modernization: Further jQuery and Backbone legacy code was cleaned up in editor and element code.
- Modernization: Event handling in several views and commands was migrated to `listenTo`, `on`, and `off`.
- New: The Ace editor is loaded locally from the theme, with no CDN dependency.
- New: External avatars can be enabled as an option under General in the Upfront dashboard.
- Fix: Avatar rendering uses local placeholder images by default rather than external Gravatar requests.

1.1.5 - 2026-08-07
-------------------------------------------------------------------------------
- Fix: Upfront AJAX no longer returns a 500 error in the link dialog after updating the Walker signature.
- Fix: Floating-region settings now guard `$el` in the sticky option.
- New: The Social element is visible and draggable in the editor again.
- Modernization: Google+ in the Social element was fully replaced by Instagram.

1.1.4 - 2026-08-06
-------------------------------------------------------------------------------
- Improved double-click interaction for text editing.
- Updated title attributes in German.

1.1.3 - 2026-08-06
-------------------------------------------------------------------------------
- Fix: Group editor.
- Fix: Saving new regions in the Builder.
- Modernization: jQuery and PHP.
- Editor UI adjustments.

1.1.2 - 2026-08-05
-------------------------------------------------------------------------------
- Fix: Images are saved correctly.
- Fixed a loading issue with some widgets.
- More and improved German translations.

1.1.1 - 2026-08-05
-------------------------------------------------------------------------------
- Fix: The color picker displays pickers correctly again.
- More and improved German translations.

1.1.0 - 2026-08-02
-------------------------------------------------------------------------------
- First release.
