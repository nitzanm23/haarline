/**
 * HaarLine: the Hebrew text of the page.
 *
 * One entry for every data-i18n and data-i18n-attr key in index.html. scripts/hebrew-page.ts
 * puts these into a copy of the page at build time, which becomes /he/. Values may hold inline
 * HTML, such as <code>, where the English element does. A test fails if a key is missing here
 * or no longer used by the page.
 */

export const PAGE_HE: Record<string, string> = {
  // --- Head ---
  "meta.title": "HaarLine | הפנים נשארות. כל השאר משתנה.",
  "meta.description":
    "HaarLine מוצא את הפנים בתמונה בעזרת OpenCV, ומטשטש, מפקסל, הופך לנגטיב או מבהיר את כל מה שמסביבן, עם חבילת Python שרצה בדפדפן.",
  "meta.ogDescription":
    "מוצאים את הפנים בתמונה עם OpenCV ומשנים את כל מה שמסביבן, עם חבילת Python שרצה בדפדפן.",
  "meta.imageAlt":
    "HaarLine במחשב נייד ובטלפון: פני כלב נשארות חדות בתוך סימוני פינות בצבע מג׳נטה, והרקע מטושטש",
  "meta.url": "https://nitzanm23.github.io/haarline/he/",
  "meta.locale": "he_IL",
  "meta.localeAlternate": "en_US",

  // --- Masthead ---
  skip: "דילוג לפקדי התמונה",
  menu: "תפריט",
  "nav.label": "ניווט בעמוד",
  "nav.code": "הקוד",
  "nav.loops": "לולאות או מערכים",
  "nav.notebook": "מחברת",
  "nav.source": "קוד המקור",
  "switch.href": "../",
  "switch.lang": "en",
  "switch.text": "English",

  // --- Studio ---
  "studio.title": "הפנים נשארות. כל השאר משתנה.",
  "studio.lede":
    "OpenCV מוצא את הפנים. ארבעה אפקטים שנכתבו ידנית עם NumPy משנים את כל מה שמסביבן. חבילת ה־Python שעושה את שניהם רצה כאן, בדפדפן שלכם.",
  "studio.starting": "מפעיל את Python…",
  "studio.loupe": "זכוכית מגדלת",
  "studio.before": "לפני",
  "studio.after": "אחרי",
  "studio.help":
    "גררו על התמונה כדי לצייר מסגרת. גררו מסגרת כדי להזיז אותה, או את הפינה שלה כדי לשנות את גודלה.",

  // --- Controls ---
  "controls.label": "פקדי התמונה",
  "controls.photo": "תמונה",
  "controls.upload": "העלאת תמונה",
  "controls.camera": "צילום במצלמה",
  "controls.private": "התמונות נשארות במכשיר הזה. שום דבר לא מועלה לשום מקום.",
  "controls.faces": "פנים",
  "controls.detect": "חיפוש פנים",
  "controls.cascades": "ארבעת המסווגים ש־OpenCV מריץ",
  "controls.hits":
    "כל הארבעה רצים. התאמה היא חלון אחד שנראה כמו פנים, והפנים עם הכי הרבה התאמות מנצחות.",
  "controls.addBox": "הוספת מסגרת",
  "controls.change": "מה לשנות",
  "controls.background": "רקע",
  "controls.face": "פנים",
  "controls.effect": "אפקט",
  "controls.blurSize": "גודל הטשטוש",
  "controls.compare": "השוואה",
  "controls.beforeAfter": "לפני ואחרי",
  "controls.download": "הורדת PNG",

  // --- The call that ran ---
  "call.title": "הקריאה שרצה עכשיו",
  "call.text":
    "כל שינוי למעלה מריץ את קוד ה־Python הזה ב־Web Worker, כש־<code>image</code> הוא הפיקסלים של התמונה במערך NumPy. זו אותה חבילת <code>haarline</code> שהמחברת ושורת הפקודה משתמשות בה.",
  "call.waiting": "ממתין לתוצאה הראשונה…",

  // --- Loops or arrays ---
  "race.title": "לולאות או מערכים",
  "race.text":
    "כל אפקט נכתב קודם כלולאות פשוטות שעוברות על כל פיקסל: קל לקרוא אותן, והן איטיות. החבילה שומרת את הלולאות האלה ומוסיפה גרסת NumPy שעושה את אותה עבודה על מערכים שלמים בבת אחת. כאן שתי הגרסאות רצות על עותק של התמונה בגודל 320 פיקסלים, עם אותן מסגרות ואותו אפקט, ואז נבדק שכל פיקסל יצא זהה.",
  "race.button": "הרצת המרוץ",
  "race.loops": "לולאות",
  "race.arrays": "מערכים",
  "race.notRun": "עוד לא רץ",

  // --- Three places ---
  "places.title": "חבילה אחת, שלושה מקומות",
  "places.notebook": "המחברת",
  "places.notebookText":
    "עוברת שלב אחרי שלב על תמונה של כלב: המסווגים של OpenCV, ארבעת האפקטים כלולאות, ואז הגרסאות המהירות. נפתחת ב־Colab בלחיצה אחת, והיא כתובה באנגלית.",
  "places.colab": "פתיחה ב־Colab",
  "places.cli": "שורת הפקודה",
  "places.cliText": "מוצאת את הפנים ושומרת את התוצאה בפקודה אחת.",
  "places.page": "העמוד הזה",
  "places.pageText":
    "Pyodide מריץ את Python 3.14, NumPy ו־OpenCV ב־WebAssembly.\u200f OpenCV נטען פעם אחת, בחיפוש הפנים הראשון, וכל תמונה נשארת במכשיר שלכם.",

  // --- Camera ---
  "camera.title": "צילום תמונה",
  "camera.cancel": "ביטול",
  "camera.shoot": "צילום",

  // --- Footer ---
  "footer.kind": "פרויקט Python · הדגמה לתיק עבודות",
  "footer.built": "HaarLine. נבנה על ידי",
};
