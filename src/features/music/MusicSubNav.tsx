import { NavLink } from 'react-router-dom';

/** Rendered only on the three Music hub pages (Songs/Podcasts/Audiobooks lists) --
 *  detail pages (a show, a book, a playlist) stay focused and skip it, same as
 *  CoursePage doesn't repeat LearnPage's chrome. */
export default function MusicSubNav() {
  return (
    <div className="subnav" role="tablist" aria-label="Music sections">
      <NavLink to="/music" end className={({ isActive }) => `subnav-pill${isActive ? ' active' : ''}`}>Songs</NavLink>
      <NavLink to="/music/podcasts" className={({ isActive }) => `subnav-pill${isActive ? ' active' : ''}`}>Podcasts</NavLink>
      <NavLink to="/music/audiobooks" className={({ isActive }) => `subnav-pill${isActive ? ' active' : ''}`}>Audiobooks</NavLink>
    </div>
  );
}
