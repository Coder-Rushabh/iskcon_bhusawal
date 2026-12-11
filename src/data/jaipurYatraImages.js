// Photos for the Jaipur Yatra page, from Wikimedia Commons (credited on the page, as their licences require).
import chittorgarh from "../assets/jaipur-yatra/jy-chittorgarh.webp";
import vijayStambh from "../assets/jaipur-yatra/jy-vijay-stambh.webp";
import sanwariya from "../assets/jaipur-yatra/jy-sanwariya.webp";
import shrinathji from "../assets/jaipur-yatra/jy-shrinathji.webp";
import hawaMahal from "../assets/jaipur-yatra/jy-hawa-mahal.webp";
import govindDev from "../assets/jaipur-yatra/jy-govind-dev.webp";
import amer from "../assets/jaipur-yatra/jy-amer.webp";
import jalMahal from "../assets/jaipur-yatra/jy-jal-mahal.webp";
import madanMohan from "../assets/jaipur-yatra/jy-madan-mohan.webp";
export { default as posterWebp } from "../assets/jaipur-yatra/jy-poster.webp";
export { default as posterJpg } from "../assets/jaipur-yatra/jy-poster.jpg";

const c = (file, artist, license) => ({ page: `https://commons.wikimedia.org/wiki/File:${file}`, artist, license });

export const PHOTOS = {
  chittorgarh: { src: chittorgarh, alt: "Chittorgarh Fort", credit: c("Chittor_Fort_-_Chittorgarh_-_Rajasthan_-_005.jpg", "Rupeshsarkar", "CC BY-SA 4.0") },
  vijayStambh: { src: vijayStambh, alt: "Vijay Stambh, Chittorgarh", credit: c("Vijay_stambh_2024.jpg", "Pikachu3704", "CC0") },
  sanwariya: { src: sanwariya, alt: "Shri Sanwaliya Seth temple", credit: c("SANWARIYA_SETH_JI_TEMPLE_CHITTORGARH.jpg", "Sohansohan1987", "CC BY-SA 4.0") },
  shrinathji: { src: shrinathji, alt: "Shrinathji, Nathdwara painting", credit: c("Shrinathji_Vitthalanath_Birthday_Shringar.jpg", "Nathdwara painter", "Public domain") },
  hawaMahal: { src: hawaMahal, alt: "Hawa Mahal, Jaipur", credit: c("East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg", "Chainwit.", "CC BY-SA 4.0") },
  govindDev: { src: govindDev, alt: "Sri Govind Dev Ji temple, Jaipur", credit: c("Govind_Dev_Ji_Temple,_Jaipur,_20191218_1059_9091.jpg", "Jakub Hałun", "CC BY-SA 4.0") },
  amer: { src: amer, alt: "Amer Fort, Jaipur", credit: c("Jaipur_03-2016_02_Amber_Fort.jpg", "A.Savin", "FAL") },
  jalMahal: { src: jalMahal, alt: "Jal Mahal, Jaipur", credit: c("Jaipur_03-2016_39_Jal_Mahal_-_Water_Palace.jpg", "A.Savin", "FAL") },
  madanMohan: { src: madanMohan, alt: "Sri Madan Mohan Ji, Karauli", credit: c("Madanmohan-ji.jpg", "Pramod Kumar Gupta, Karauli administration", "CC BY-SA 4.0") },
};

export const GALLERY = ["hawaMahal", "amer", "govindDev", "jalMahal", "vijayStambh", "chittorgarh"];

// Destinations and itinerary days are free text edited by counsellors, so match photos by keyword.
const KEYWORDS = [
  [/karauli|madan/i, "madanMohan"],
  [/sanwal|sanwar|sawariya|sawaliya|mandaph/i, "sanwariya"],
  [/nathdwara|shrinath/i, "shrinathji"],
  [/govind/i, "govindDev"],
  [/amer|amber|kanak/i, "amer"],
  [/vijay stambh/i, "vijayStambh"],
  [/chittor|meera/i, "chittorgarh"],
  [/jaipur|hawa/i, "hawaMahal"],
];

export function photoFor(...texts) {
  const text = texts.filter(Boolean).join(" ");
  const hit = KEYWORDS.find(([re]) => re.test(text));
  return hit ? PHOTOS[hit[1]] : null;
}
