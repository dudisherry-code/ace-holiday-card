import { asset } from '../data/asset';
export const BACKGROUND = {
  day: asset('media/home-day-4k.webp'),
  night: asset('media/home-night-4k.webp'),
  video: asset('media/home-transition-4k.mp4'),
};

const KEY = 'ace.festive.played';
export const festiveDone = () => sessionStorage.getItem(KEY) === '1';
export const markFestiveDone = () => sessionStorage.setItem(KEY, '1');
export const resetFestive = () => sessionStorage.removeItem(KEY);
