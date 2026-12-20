import { PixelArt } from './PixelArt'

/** The landing page landscape: mountains, a frozen lake, an igloo and a bonfire. Purely decorative. */
export function WinterScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="mountains" />
      <div className="far-land" />
      <div className="lake">
        <PixelArt name="lake" size={5} />
        <div className="fishers">
          <PixelArt name="fisher" size={3} colours={{ H: '#d4213d', T: '#2a6f97' }} />
          <PixelArt name="fisher" size={3} colours={{ H: '#f7c948', T: '#2f8f5b', C: '#9a6240' }} flip />
        </div>
      </div>
      <div className="far-trees"><PixelArt name="tree" size={2} /><PixelArt name="tree" size={3} /><PixelArt name="tree" size={2} /></div>
      <div className="near-land" />
      <PixelArt name="igloo" size={6} className="igloo" />
      <PixelArt name="tree" size={6} className="tree-left" />
      <PixelArt name="tree" size={7} className="tree-right" />
      <PixelArt name="snowman" size={4} className="scene-snowman" />
      <div className="camp">
        <div className="camp-glow" />
        <div className="camp-back">
          <PixelArt name="friend" size={5} colours={{ H: '#2f8f5b', T: '#f08a24', C: '#9a6240' }} />
          <PixelArt name="friend" size={5} colours={{ H: '#d4213d', T: '#7d5ba6' }} />
        </div>
        <div className="camp-front">
          <PixelArt name="sitter" size={5} colours={{ H: '#f7c948', T: '#d4213d' }} />
          <div className="fire">
            <PixelArt name="fire" size={5} />
            <PixelArt name="fire" size={5} flip />
            <i /><i /><i />
          </div>
          <PixelArt name="sitter" size={5} colours={{ H: '#2a6f97', T: '#2f8f5b', C: '#c98a5e' }} flip />
        </div>
      </div>
    </div>
  )
}
