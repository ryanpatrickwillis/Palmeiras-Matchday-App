MICKLEOVER FC PALMEIRAS — MATCHDAY MANAGER

Standalone iPhone Progressive Web App for Mickleover FC Palmeiras.

DEFAULT SQUAD
Lane (suggested goalkeeper), George, Ginge, Louie, Tommo, Oz and Rex.
Any squad member can be selected as the starting goalkeeper. If the goalkeeper
is substituted off, the paired incoming player automatically takes over in goal.

MATCH FORMATS
- 2 x 20 minutes
- 4 x 10 minutes

SUBSTITUTIONS
- Double substitution is the default.
- Single substitution remains available.
- A goalkeeper substitution automatically transfers the goalkeeper role to the
  incoming player paired with the goalkeeper coming off.

PUBLISH
1. Create a separate public GitHub repository named Palmeiras-Matchday-App.
2. Upload all files in this folder to the repository root.
3. Settings -> Pages -> Deploy from a branch -> main -> /(root) -> Save.
4. Wait for the Pages deployment to succeed.
5. Open the published HTTPS URL in Safari on iPhone and use Share -> Add to Home Screen.

DATA
This app uses a separate local-storage namespace from Santos Matchday, so squad and
match history remain separate. Match data is stored locally on this iPhone/browser.
Export match history to CSV periodically. Do not clear website data if you want to
preserve local records.

BRANDING
- palmeiras-badge.jpg is the supplied Mickleover FC Palmeiras club badge.
- The same badge is used for the app header, match graphic and home-screen icons.

VERSION 5 FIXES
- Match graphic includes every player with a goal or assist; larger contribution lists use two columns so a seventh player, including a goalkeeper assist, is not omitted.
- In 2 x 20 matches, the clock no longer auto-stops at 20:00 or 40:00. Coach ends each half/full time manually; the next half resets the period clock while player playing-time totals continue accumulating.
- 4 x 10 quarter timing remains automatic and unchanged.


VERSION 6 – MATCH GRAPHICS AND HISTORY
- The exported graphic combines the final score, Player of the Match and full match contributions in one image.
- The contributions panel grows vertically to fit every player with a goal or assist and separately lists opposition own goals and Palmeiras own goals conceded. No fixed row limit or overlapping labels.
- Completed match graphics are saved as compressed JPEGs in each local match-history record.
- History includes a graphic preview and REBUILD GRAPHIC action. Rebuild uses the saved match events, score, opposition, POTM and player-name snapshot.
- Player names are snapshotted at kick-off so historical records remain correctly labelled after squad edits.
- All periods are coach-controlled: the clock can run beyond 20/40 or 10-minute period targets. Tap END PERIOD manually; the next period clock resets to zero while match elapsed and player playing-time totals remain aggregated.
- Existing Palmeiras squad, badge, double-sub default, single-sub option, history deletion and CSV export are retained.
- Match data and saved images remain local to this browser/device.


VERSION 7 – EA FC STYLE MATCH GRAPHIC
- Same design as Santos Matchday: red/black stripes, gold piping, angled score panel, gold Player of the Match card and ranked contribution rows.
- Every scorer and assister is shown, plus both kinds of own goal. Headline font is Anton (anton.ttf, SIL Open Font Licence).
- History stores a smaller preview and removes the oldest previews if storage fills up.
- Use REBUILD GRAPHIC in History to restyle past matches.
- Upload ALL files, including anton.ttf, to the repository root. Cache bumped to palmeiras-matchday-v7.

VERSION 8
- The live match is saved continuously and restored after a crash or restart. New DISCARD MATCH button.
- Own goals are no longer listed on the match graphic (they still count in the score).
- Rebuild Graphic is blocked while a match is in progress.
- Cache bumped to palmeiras-matchday-v8.
