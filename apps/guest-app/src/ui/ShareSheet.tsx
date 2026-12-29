import * as React from 'react';

import { Box } from './Box';
import { Icon } from './Icon';
import { Img } from './Img';
import { Shade } from './Layer';
import { T } from './T';
import { Tap } from './Tap';

import type { Look } from './style';
import type { Sample } from '@/data/demo';

export interface ShareSheetProps {
  /** From `shareVals` of the screen. */
  readonly share: Sample;
  readonly title: string;
  readonly name: string;
  readonly about: string;
  readonly img: string;
  readonly at?: string | undefined;
  readonly art?: Look | undefined;
}

/** Share by link, story, message or to friends. */
export function ShareSheet({
  share,
  title,
  name,
  about,
  img,
  at,
  art,
}: ShareSheetProps): React.JSX.Element {
  return (
    <Box
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 80,
      }}
    >
      <Shade
        onPress={share.shutShare}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          backgroundColor: 'rgba(0,0,0,.62)',
          animation: 'fade .25s ease-out',
        }}
      />
      <Box
        label={title}
        role="dialog"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#141414',
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingTop: 10,
          paddingHorizontal: 16,
          paddingBottom: 34,
          animation: 'sheet .38s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <Box
          quiet
          style={{
            width: 40,
            height: 5,
            borderRadius: 3,
            backgroundColor: '#4A4A4A',
            marginHorizontal: 'auto',
            marginBottom: 16,
          }}
        />
        <T
          heading
          style={{
            marginHorizontal: 4,
            marginBottom: 14,
            color: '#fff',
            textAlign: 'left',
            fontSize: 20,
            fontWeight: '600',
            letterSpacing: -0.24,
          }}
        >
          {title}
        </T>
        <Box
          style={{
            gap: 14,
            alignItems: 'center',
            padding: 12,
            borderRadius: 20,
            backgroundColor: '#1C1C1C',
            flexDirection: 'row',
          }}
        >
          <Img
            src={img}
            at={at}
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              ...art,
            }}
          />
          <Box
            style={{
              flexShrink: 1,
            }}
          >
            <T
              style={{
                color: '#fff',
                textAlign: 'left',
                fontSize: 17,
                fontWeight: '600',
              }}
            >
              {name}
            </T>
            <T
              style={{
                marginTop: 2,
                color: '#A8A8A8',
                textAlign: 'left',
                fontSize: 14,
              }}
            >
              {about}
            </T>
          </Box>
        </Box>
        <Box
          style={{
            marginTop: 12,
            alignItems: 'center',
            gap: 10,
            minHeight: 56,
            borderRadius: 18,
            backgroundColor: '#1F1F1F',
            paddingRight: 8,
            paddingLeft: 18,
            flexDirection: 'row',
            boxSizing: 'content-box',
          }}
        >
          <T
            lines={1}
            style={{
              flex: 1,
              overflow: 'hidden',
              color: '#E0E0E0',
              textAlign: 'left',
              fontSize: 16,
            }}
          >
            {share.shareLink}
          </T>
          <Tap
            onPress={share.copyLink}
            style={{
              height: 44,
              minWidth: 84,
              paddingHorizontal: 16,
              borderRadius: 22,
              background: share.cbg,
              transition: 'background .2s,color .2s',
            }}
          >
            <T
              style={{
                color: share.cc,
                fontSize: 15,
                fontWeight: '600',
              }}
            >
              {share.copyT}
            </T>
          </Tap>
        </Box>
        <Box
          style={{
            marginTop: 20,
            justifyContent: 'space-around',
            flexDirection: 'row',
          }}
        >
          <Tap
            onPress={share.sh_story}
            style={{
              alignItems: 'center',
              gap: 8,
              minWidth: 72,
            }}
          >
            <Box
              style={{
                width: 58,
                height: 58,
                borderRadius: '50%',
                boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                background:
                  'radial-gradient(circle at 30% 107%,#FDF497 0%,#FDF497 5%,#FD5949 45%,#D6249F 60%,#285AEB 90%)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="instagram" size={24} />
            </Box>
            <T
              style={{
                color: '#D0D0D0',
                fontSize: 14,
                fontWeight: '500',
              }}
            >
              Story
            </T>
          </Tap>
          <Tap
            onPress={share.sh_msg}
            style={{
              alignItems: 'center',
              gap: 8,
              minWidth: 72,
            }}
          >
            <Box
              style={{
                width: 58,
                height: 58,
                borderRadius: '50%',
                boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                background: 'linear-gradient(180deg,#5BF675,#0CBD2A)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="chat" size={24} />
            </Box>
            <T
              style={{
                color: '#D0D0D0',
                fontSize: 14,
                fontWeight: '500',
              }}
            >
              Messages
            </T>
          </Tap>
          <Tap
            onPress={share.sh_friends}
            style={{
              alignItems: 'center',
              gap: 8,
              minWidth: 72,
            }}
          >
            <Box
              style={{
                width: 58,
                height: 58,
                borderRadius: '50%',
                backgroundColor: '#FF6B3F',
                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="people" size={24} />
            </Box>
            <T
              style={{
                color: '#D0D0D0',
                fontSize: 14,
                fontWeight: '500',
              }}
            >
              Friends
            </T>
          </Tap>
          <Tap
            onPress={share.sh_more}
            style={{
              alignItems: 'center',
              gap: 8,
              minWidth: 72,
            }}
          >
            <Box
              style={{
                width: 58,
                height: 58,
                borderRadius: '50%',
                boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                background: 'linear-gradient(180deg,#4A4A4A,#2A2A2A)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="more" size={24} />
            </Box>
            <T
              style={{
                color: '#D0D0D0',
                fontSize: 14,
                fontWeight: '500',
              }}
            >
              More
            </T>
          </Tap>
        </Box>
      </Box>
    </Box>
  );
}
