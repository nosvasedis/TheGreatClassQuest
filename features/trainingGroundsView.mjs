// /features/trainingGroundsView.mjs: one door to the Training Grounds markup builders.
// Pure: no Firestore, no state. trainingGrounds.js feeds them data, and previews can too.
//   places    the four painted places and the game emblems     bits    shared pieces
//   hoardView, mapView, councilView    each game's board        deskView   what lies under it
//   howToView    the How to play picture book
export { placeHtml, emblemSvg } from './trainingGrounds/places.mjs';
export { knotsHtml, milestoneHtml, noClassHtml, loadingStageHtml, loadFailedHtml } from './trainingGrounds/bits.mjs';
export { hoardStageHtml } from './trainingGrounds/hoardView.mjs';
export { mapStageHtml, printableScrapsHtml } from './trainingGrounds/mapView.mjs';
export { councilStageHtml } from './trainingGrounds/councilView.mjs';
export { controlsHtml, controlsNoClassHtml, logHtml, shelfHtml } from './trainingGrounds/deskView.mjs';
export { howToHtml } from './trainingGrounds/howToView.mjs';
