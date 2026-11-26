import React, { useState } from 'react';

export default function StoryViewerModal({ story, onClose }) {
  if (!story) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(0, 0, 0, 0.88)',
      backdropFilter: 'blur(10px)',
      zIndex: 300,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        maxWidth: '420px',
        width: '100%',
        height: '90vh',
        maxHeight: '740px',
        backgroundColor: '#111',
        borderRadius: 'var(--md-shape-xl)',
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
      }}>
        {/* Story Progress Bar */}
        <div style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          right: '12px',
          height: '3px',
          backgroundColor: 'rgba(255,255,255,0.3)',
          borderRadius: '3px',
          zIndex: 10,
          overflow: 'hidden'
        }}>
          <div style={{
            height: '100%',
            backgroundColor: '#ffffff',
            width: '100%',
            animation: 'storyProgress 5s linear forwards'
          }} />
        </div>

        {/* Story Header */}
        <div style={{
          position: 'absolute',
          top: '22px',
          left: '16px',
          right: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 10,
          color: '#ffffff'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src={story.cover}
              alt="avatar"
              style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1px solid white' }}
            />
            <div>
              <div style={{ fontSize: '13px', fontWeight: '700' }}>aura_couture</div>
              <div style={{ fontSize: '11px', opacity: 0.8 }}>{story.title} &bull; 2h ago</div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(0,0,0,0.4)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <span className="icon">close</span>
          </button>
        </div>

        {/* Story Main Visual */}
        <div style={{ flex: 1, position: 'relative' }}>
          <img
            src={story.cover}
            alt={story.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div style={{
            position: 'absolute',
            bottom: '80px',
            left: '16px',
            right: '16px',
            backgroundColor: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(6px)',
            padding: '12px 16px',
            borderRadius: 'var(--md-shape-md)',
            color: '#ffffff',
            fontSize: '13px'
          }}>
            <strong style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>{story.title} Reel</strong>
            <span>Behind-the-scenes handloom weaving & real bride drape sessions. Tap to inquire availability on WhatsApp.</span>
          </div>
        </div>

        {/* Interactive Story Footer */}
        <div style={{
          padding: '16px',
          backgroundColor: '#000000',
          display: 'flex',
          gap: '10px'
        }}>
          <input
            type="text"
            placeholder="Send quick reply..."
            style={{
              flex: 1,
              padding: '10px 16px',
              borderRadius: 'var(--md-shape-full)',
              backgroundColor: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: 'white',
              fontSize: '13px',
              outline: 'none'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                alert(`Reply sent: "${e.currentTarget.value}"`);
                e.currentTarget.value = '';
              }
            }}
          />
          <a
            href={`https://wa.me/919876543210?text=I%20saw%20your%20story%20"${story.title}"%20and%20want%20to%20know%20more!`}
            target="_blank"
            rel="noreferrer"
            style={{
              backgroundColor: '#25D366',
              color: '#ffffff',
              borderRadius: '50%',
              width: '42px',
              height: '42px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none'
            }}
          >
            <span className="icon" style={{ fontSize: '20px' }}>chat</span>
          </a>
        </div>
      </div>
    </div>
  );
}
