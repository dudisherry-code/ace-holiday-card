/*
  Ace's homepage (screenshot 02), with the festive background and a campaign
  welcome. Structure, sizes and the corner controls follow the screenshot.
*/
import { HatGlasses, UserPen } from 'lucide-react';
import { Composer } from '../composer/Composer';
import { CarryOver } from '../chat/bonus';
import { FestiveBackground } from './FestiveBackground';
import { USER } from '../data/contacts';
import './home.css';


export function Home() {
  return (
    <section className="home" aria-labelledby="welcome">
      <FestiveBackground />
      <button type="button" className="home-corner home-private" aria-label="Private window"><HatGlasses /></button>
      <div className="home-center">
        <h1 id="welcome" className="welcome">Happy Holidays, {USER.first}!</h1>
        <Composer />
        <CarryOver />
      </div>
      <button type="button" className="home-personalize"><UserPen aria-hidden="true" /> Personalize</button>
      <p className="home-disclaimer">Ace can make mistakes. Check important info.</p>
    </section>
  );
}
