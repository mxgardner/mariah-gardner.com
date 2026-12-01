# Mariah Gardner — portfolio in progress

Open `index.html` directly in your browser. The site uses HTML, shared CSS, system fonts, and a local SVG. No installation, server, JavaScript, or build step is needed.

## Information architecture

The homepage has an introduction followed by three collections:

1. **Research** (`#work`): Beadle, Case by Case, Computational Ceramics, and a quieter Studio-Based Workshop Study entry.
2. **Projects** (`#projects`): exactly three software cards—Beadle CAD Tool, Planet Score, and Hackathon Project.
3. **Creative Practice** (`#creative`): Filmmaking, Creative Writing, and Ceramics.

The shared navigation is Research / Projects / Creative Practice / About. `about.html` contains the biography, education, student leadership, links to publication details, and contact placeholders. There are no separate homepage leadership, publication, About, or contact sections. The `work` anchor is retained for existing research links.

## Pages preserved

- `case-study.html`: Beadle research, publication metadata, DOI, and award.
- `case-by-case.html`: Case by Case research, publication metadata, and DOI.
- `computational-ceramics.html`: Computational Ceramics research.
- `svg-to-stl.html`: earlier digital fabrication work, linked from About.
- `projects/beadle-cad.html`, `projects/planet-score.html`, `projects/pinky-promise.html`, `projects/gwc-website.html`, `projects/quantum-chess.html`, `projects/hsnt-senior-design.html`: separate software project pages.
- `creative/filmmaking.html`, `creative/creative-writing.html`, `creative/ceramics.html`: creative collections with styled image and content placeholders.

Related-work links continue to connect the Beadle paper and CAD tool, computational ceramics and studio ceramics, and 3D practice and fabrication software. Existing case-study filenames, narrative headings, and DOI links remain unchanged.

## Editing

- **Homepage:** edit the three collections in `index.html`. The first three research entries and all software projects use `article.project`. The fourth research entry uses `article.research-note`. Creative categories use `article.creative-card`.
- **About:** edit biography, education, and leadership in `about.html`. Replace `hello@example.com` in both text and `mailto:` URL, then add real GitHub and LinkedIn profile links. No real contact details have been supplied yet.
- **Research and software pages:** replace bracketed prompts with confirmed questions, implementation details, contributions, findings, and reflections. Do not infer unknown technologies, features, outcomes, or Planet Score carbon-impact methodology.
- **Images:** create `assets/images/` when authentic assets are ready. Replace graphic placeholders with images and use descriptive alt text for meaningful content. Add captions and credits inside the surrounding figures. All current graphics are explicitly labeled placeholders, not research artifacts, screenshots, or finished artwork.
- **Creative galleries:** replace `gallery-placeholder` blocks in each creative page with actual images. Add titles, years, roles/materials, and descriptions. Duplicate a complete `gallery-entry` article for more work; `gallery-feature` makes an entry span both columns.
- **Paths:** nested project and creative pages use `../styles.css`, `../assets/images/filename.jpg`, and `../index.html`. Keep repository, demo, and video destinations as plain placeholder text until confirmed URLs are available.
- **Design:** reusable colors, fonts, width, and spacing live at the top of `styles.css`. The original parchment, sage, oxblood, serif typography, botanical illustration, and designed placeholders are preserved.

## Verification

Check all 12 pages at 375px, 768px, and 1440px after changes. Follow navigation, project links, cross-links, and return links; check keyboard focus, the skip link, reduced-motion behavior, and the STEMposium disclosure on About. Browser layout checks do not replace a full screen-reader or cross-browser review.
