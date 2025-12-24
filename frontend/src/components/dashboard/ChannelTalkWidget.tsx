'use client';

/**
 * Channel Talk Widget Integration
 * 
 * Loads Channel Talk widget on parent dashboard only
 * Auto-populates parent context for support
 * Phase 9: Chat Support Integration
 */

import { useEffect } from 'react';
import type { Parent } from '@/types/firestore';

interface ChannelTalkWidgetProps {
  parent: Parent;
}

declare global {
  interface Window {
    ChannelIO?: any;
    ChannelIOInitialized?: boolean;
  }
}

export default function ChannelTalkWidget({ parent }: ChannelTalkWidgetProps) {
  useEffect(() => {
    const pluginKey = process.env.NEXT_PUBLIC_CHANNEL_TALK_PLUGIN_KEY;
    
    // Early return if plugin key not configured - prevents widget initialization
    if (!pluginKey || pluginKey === 'XXXX-XXXX') {
      if (process.env.NODE_ENV === 'development') {
        console.warn('Channel Talk plugin key not configured');
      }
      return;
    }

    // Prevent double initialization
    if (window.ChannelIOInitialized) {
      return;
    }

    // Load Channel Talk script
    const script = document.createElement('script');
    script.src = 'https://cdn.channel.io/plugin/ch-plugin.js';
    script.async = true;
    script.onload = () => {
      if (window.ChannelIO) {
        window.ChannelIO('boot', {
          pluginKey,
          appearance: 'light',
          language: 'ko',
          // Auto-populate parent context
          profile: {
            name: parent.displayName,
            email: parent.email,
            mobileNumber: parent.phoneNumber,
            // Custom attributes for support context
            parentId: parent.schemaVersion ? undefined : parent.email, // Use email as fallback identifier
            subscriptionStatus: parent.subscriptionStatus,
            subscriptionTier: parent.subscriptionTier || 'none',
            childrenCount: parent.childrenSummary?.length || 0,
            accountCreatedAt: parent.accountCreatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          },
          // Hide widget on child login pages (only show on parent dashboard)
          hideDefaultLauncher: false,
        });
        window.ChannelIOInitialized = true;
      }
    };
    document.head.appendChild(script);

    // Cleanup
    return () => {
      if (window.ChannelIO) {
        window.ChannelIO('shutdown');
        window.ChannelIOInitialized = false;
      }
    };
  }, [parent]);

  // This component doesn't render anything visible
  // Channel Talk widget appears as a floating button
  return null;
}


