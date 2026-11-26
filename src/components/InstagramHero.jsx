import React from 'react';
import { INSTAGRAM_HIGHLIGHTS } from '../data/products';

export default function InstagramHero({ onExploreClick, onSelectStory }) {
  return (
    <section style={{
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '24px 20px 8px 20px'
    }}>
      {/* Editorial Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #f7ebeb 0%, #ffd9de 50%, #fdf1f2 100%)',
        borderRadius: 'var(--md-shape-xl)',
        padding: '36px 32px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        alignItems: 'center',
        gap: '28px',
        boxShadow: 'var(--md-elevation-1)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Left Side: Brand Narrative */}
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
            padding: '6px 14px',
            borderRadius: 'var(--md-shape-full)',
            fontSize: '12px',
            fontWeight: '600',
            color: 'var(--md-sys-color-primary)',
            marginBottom: '16px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <span className="icon" style={{ fontSize: '16px' }}>verified</span>
            <span>Curated from Instagram Live & Studio Drape Sessions</span>
          </div>

          <h2 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 'clamp(28px, 4vw, 42px)',
            lineHeight: 1.15,
            color: 'var(--md-sys-color-on-surface)',
            fontWeight: 700,
            marginBottom: '12px'
          }}>
            Timeless Sarees & Couture <br />
            <span style={{ fontStyle: 'italic', fontWeight: 400, color: 'var(--md-sys-color-primary)' }}>
              crafted for unforgettable celebrations
            </span>
          </h2>

          <p style={{
            fontSize: '15px',
            color: 'var(--md-sys-color-on-surface-variant)',
            lineHeight: 1.6,
            maxWidth: '480px',
            marginBottom: '24px'
          }}>
            Direct from our atelier to your wardrobe. See the weave, touch the pure zari craftsmanship, and order directly on WhatsApp or checkout instantly with all domestic & international payments.
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={onExploreClick}
              style={{
                backgroundColor: 'var(--md-sys-color-primary)',
                color: 'var(--md-sys-color-on-primary)',
                border: 'none',
                padding: '12px 28px',
                borderRadius: 'var(--md-shape-full)',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: 'var(--md-elevation-2)'
              }}
            >
              <span>Explore Boutique Edit</span>
              <span className="icon" style={{ fontSize: '18px' }}>arrow_forward</span>
            </button>

            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                color: 'var(--md-sys-color-on-surface)',
                border: '1px solid var(--md-sys-color-outline-variant)',
                padding: '12px 24px',
                borderRadius: 'var(--md-shape-full)',
                fontWeight: '600',
                fontSize: '14px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span className="icon" style={{ fontSize: '18px', color: '#E1306C' }}>photo_camera</span>
              <span>Watch Instagram Reels</span>
            </a>
          </div>
        </div>

        {/* Right Side: Visual Preview */}
        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
          <div
            onClick={onExploreClick}
            style={{
              width: '180px',
              height: '260px',
              borderRadius: 'var(--md-shape-xl)',
              overflow: 'hidden',
              boxShadow: 'var(--md-elevation-3)',
              transform: 'rotate(-3deg)',
              cursor: 'pointer'
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80"
              alt="Rose gold saree"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          <div
            onClick={onExploreClick}
            style={{
              width: '180px',
              height: '260px',
              borderRadius: 'var(--md-shape-xl)',
              overflow: 'hidden',
              boxShadow: 'var(--md-elevation-4)',
              transform: 'translateY(-14px) rotate(2deg)',
              border: '3px solid #ffffff',
              cursor: 'pointer'
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=600&q=80"
              alt="Hand painted saree"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>
      </div>

      {/* Instagram Story Highlights Bar (Clickable to open stories) */}
      <div style={{
        marginTop: '24px',
        padding: '12px 0',
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        overflowX: 'auto'
      }}>
        <div style={{
          fontSize: '12px',
          fontWeight: '700',
          textTransform: 'uppercase',
          letterSpacing: '1.2px',
          color: 'var(--md-sys-color-primary)',
          whiteSpace: 'nowrap'
        }}>
          Stories &bull;
        </div>
        {INSTAGRAM_HIGHLIGHTS.map(story => (
          <div
            key={story.id}
            onClick={() => onSelectStory(story)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: 'var(--md-shape-full)',
              padding: '2px',
              background: 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.06)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              <div style={{
                width: '100%',
                height: '100%',
                borderRadius: 'var(--md-shape-full)',
                border: '2px solid white',
                overflow: 'hidden'
              }}>
                <img
                  src={story.cover}
                  alt={story.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            </div>
            <span style={{
              fontSize: '11px',
              fontWeight: '500',
              color: 'var(--md-sys-color-on-surface)'
            }}>
              {story.title}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
