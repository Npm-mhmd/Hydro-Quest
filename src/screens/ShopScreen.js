import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../design/theme';
import { BUDDIES, formatNumber } from '../domain/game';
import { BuddySprite, PixelIcon } from '../components/PixelSprite';
import { PixelButton, PixelCard, SectionTitle } from '../components/PixelUI';

const BUDDY_BG = {
  pip: { bg: '#123A59', floor: '#1D5D7E' },
  sprout: { bg: '#1B4134', floor: '#2E6A4A' },
  fizz: { bg: '#2D2A63', floor: '#4A3F8F' },
  nova: { bg: '#4D2B2B', floor: '#7A3F35' },
};

function BuddyCard({ buddy, owned, active, coins, onBuy, onEquip }) {
  const scene = BUDDY_BG[buddy.id] || BUDDY_BG.pip;
  const affordable = coins >= buddy.price;
  return (
    <PixelCard style={styles.buddyCard} contentStyle={styles.buddyFace} tone={active ? 'cyan' : 'panel'}>
      <View style={[styles.scene, { backgroundColor: scene.bg }]}>
        <View style={styles.sceneStars}>
          <View style={[styles.sceneStar, { backgroundColor: COLORS.cyan }]} />
          <View style={[styles.sceneStar, { backgroundColor: COLORS.amber, width: 4, height: 4 }]} />
          <View style={[styles.sceneStar, { backgroundColor: COLORS.ink, width: 3, height: 3 }]} />
        </View>
        <View style={styles.spriteStage}>
          <BuddySprite buddyId={buddy.id} pixelSize={4} animated={owned} />
        </View>
        <View style={[styles.sceneFloor, { backgroundColor: scene.floor }]} />
        {active ? (
          <View style={styles.activeFlag}>
            <Text style={styles.activeFlagText}>ACTIVE</Text>
          </View>
        ) : null}
        {!owned ? (
          <View style={styles.lockedShade}>
            <PixelIcon name="lock" size={3} color="muted" />
          </View>
        ) : null}
      </View>

      <View style={styles.buddyInfo}>
        <Text style={styles.buddyName}>{buddy.name.toUpperCase()}</Text>
        <Text style={styles.buddySpecies}>{buddy.species.toUpperCase()}</Text>
        <Text style={styles.buddyBlurb}>{buddy.blurb}</Text>
      </View>

      <View style={styles.buddyAction}>
        {active ? (
          <View style={styles.equippedTag}>
            <PixelIcon name="check" size={2} color="lime" style={{ marginRight: 6 }} />
            <Text style={styles.equippedText}>EQUIPPED</Text>
          </View>
        ) : owned ? (
          <PixelButton
            label="EQUIP"
            tone="cyan"
            size="sm"
            compact
            fullWidth
            onPress={() => onEquip(buddy.id)}
            testID={`equip-${buddy.id}`}
            accessibilityLabel={`Equip ${buddy.name}`}
          />
        ) : (
          <>
            <PixelButton
              label={`${buddy.price} COINS`}
              tone={affordable ? 'amber' : 'dark'}
              size="sm"
              compact
              fullWidth
              icon="coin"
              iconColor="amber"
              onPress={() => onBuy(buddy.id)}
              testID={`buy-${buddy.id}`}
              accessibilityLabel={`Unlock ${buddy.name} for ${buddy.price} coins`}
            />
            {!affordable ? (
              <Text style={styles.needMore}>NEED {formatNumber(buddy.price - coins)} MORE</Text>
            ) : null}
          </>
        )}
      </View>
    </PixelCard>
  );
}

export function ShopScreen({ coins, ownedBuddies, activeBuddy, onBuy, onEquip }) {
  const rows = [];
  for (let index = 0; index < BUDDIES.length; index += 2) {
    rows.push(BUDDIES.slice(index, index + 2));
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      testID="shop-screen"
    >
      <PixelCard style={styles.walletCard} contentStyle={styles.walletFace} tone="amber">
        <View style={styles.flex}>
          <Text style={styles.walletKicker}>BUDDY SHOP</Text>
          <View style={styles.walletRow}>
            <PixelIcon name="coin" size={4} color="amber" style={{ marginRight: 10 }} />
            <Text style={styles.walletCoins}>{formatNumber(coins)}</Text>
            <Text style={styles.walletLabel}> COINS</Text>
          </View>
        </View>
        <View style={styles.squadBadge}>
          <Text style={styles.squadNumber}>
            {ownedBuddies.length}/{BUDDIES.length}
          </Text>
          <Text style={styles.squadLabel}>SQUAD</Text>
        </View>
      </PixelCard>

      <SectionTitle title="PIXEL BUDDIES" icon="shop" />
      <View style={styles.grid}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((buddy) => (
              <BuddyCard
                key={buddy.id}
                buddy={buddy}
                owned={ownedBuddies.includes(buddy.id)}
                active={activeBuddy === buddy.id}
                coins={coins}
                onBuy={onBuy}
                onEquip={onEquip}
              />
            ))}
          </View>
        ))}
      </View>

      <PixelCard contentStyle={styles.earnCard} tone="deep">
        <View style={styles.earnRow}>
          <PixelIcon name="star" size={3} color="cyan" style={{ marginRight: 10 }} />
          <View style={styles.flex}>
            <Text style={styles.earnTitle}>HOW TO EARN COINS</Text>
            <Text style={styles.earnBody}>
              Claim daily quests, hit your water goal (+15), and unlock badges. Your squad sticks around forever.
            </Text>
          </View>
        </View>
      </PixelCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 26,
  },
  walletCard: {
    marginBottom: 16,
  },
  walletFace: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  walletKicker: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.amber,
    letterSpacing: 0.5,
    marginBottom: 7,
  },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletCoins: {
    fontFamily: FONTS.press,
    fontSize: 20,
    lineHeight: 28,
    color: COLORS.ink,
  },
  walletLabel: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 14,
    color: COLORS.inkSoft,
    marginTop: 6,
  },
  squadBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.panelDeep,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginLeft: 8,
  },
  squadNumber: {
    fontFamily: FONTS.press,
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.amber,
  },
  squadLabel: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 9,
    color: COLORS.muted,
    marginTop: 3,
  },
  grid: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  buddyCard: {
    flex: 1,
  },
  buddyFace: {
    padding: 0,
    overflow: 'hidden',
  },
  scene: {
    height: 128,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    overflow: 'hidden',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.outline,
  },
  sceneStars: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    height: 30,
  },
  sceneStar: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  spriteStage: {
    marginBottom: 12,
    zIndex: 2,
  },
  sceneFloor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 26,
    borderTopWidth: 2,
    borderTopColor: COLORS.outline,
  },
  activeFlag: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: COLORS.lime,
    borderWidth: 2,
    borderColor: COLORS.outline,
    paddingHorizontal: 5,
    paddingVertical: 2,
    zIndex: 3,
  },
  activeFlagText: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 9,
    color: COLORS.limeInk,
  },
  lockedShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(4, 7, 15, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  buddyInfo: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
    flex: 1,
  },
  buddyName: {
    fontFamily: FONTS.press,
    fontSize: 10,
    lineHeight: 16,
    color: COLORS.ink,
  },
  buddySpecies: {
    fontFamily: FONTS.press,
    fontSize: 6,
    lineHeight: 10,
    color: COLORS.cyan,
    marginTop: 3,
    marginBottom: 6,
  },
  buddyBlurb: {
    fontFamily: FONTS.body,
    fontSize: 17,
    lineHeight: 18,
    color: COLORS.muted,
  },
  buddyAction: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  equippedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.outline,
    backgroundColor: COLORS.lime,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  equippedText: {
    fontFamily: FONTS.press,
    fontSize: 7,
    lineHeight: 12,
    color: COLORS.limeInk,
  },
  needMore: {
    fontFamily: FONTS.press,
    fontSize: 5,
    lineHeight: 9,
    color: COLORS.coral,
    textAlign: 'center',
    marginTop: 7,
  },
  earnCard: {
    marginTop: 16,
    padding: 13,
  },
  earnRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  earnTitle: {
    fontFamily: FONTS.press,
    fontSize: 8,
    lineHeight: 13,
    color: COLORS.cyan,
    marginBottom: 5,
  },
  earnBody: {
    fontFamily: FONTS.body,
    fontSize: 18,
    lineHeight: 20,
    color: COLORS.inkSoft,
  },
});
