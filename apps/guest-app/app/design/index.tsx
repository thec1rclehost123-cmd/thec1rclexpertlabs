import { Redirect, router } from 'expo-router';
import * as React from 'react';
import { FlatList } from 'react-native';

import { showDesign } from '@/config/env';
import { STATES } from '@/design/states';
import { Icon, Page, T, Tap, safeTop } from '@/ui';

const ALL = Object.entries(STATES).sort(([a], [b]) => parseInt(a, 10) - parseInt(b, 10));

/** Every designed screen, for testing. Not part of the app guests get. */
export default function DesignList(): React.JSX.Element {
  if (!showDesign) return <Redirect href="/" />;
  return (
    <Page>
      <FlatList
        data={ALL}
        keyExtractor={([number]) => number}
        contentContainerStyle={{
          paddingTop: safeTop(64),
          paddingHorizontal: 20,
          paddingBottom: 48,
        }}
        ListHeaderComponent={
          <T heading style={{ color: '#fff', fontSize: 32, fontWeight: '700', marginBottom: 16 }}>
            Every screen
          </T>
        }
        renderItem={({ item: [number, state] }) => (
          <Tap
            role="link"
            onPress={() => {
              router.push(`/design/${number}`);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 }}
          >
            <T style={{ color: '#A1A1A6', fontSize: 15, width: 40 }}>{number}</T>
            <T style={{ color: '#fff', fontSize: 17, flex: 1 }}>{state.title}</T>
            {state.look ? (
              <T style={{ color: '#A1A1A6', fontSize: 13 }}>
                {state.look === 'new' ? 'Look not approved' : 'Not final'}
              </T>
            ) : null}
            <Icon name="forward" size={16} color="#8E8E93" />
          </Tap>
        )}
      />
    </Page>
  );
}
