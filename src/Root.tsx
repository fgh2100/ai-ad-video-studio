import React from 'react';
import { Composition } from 'remotion';
import { CommercialPromo } from './compositions/CommercialPromo';
import {
  defaultGreenScreenProps,
  GreenScreenDemo,
  GreenScreenDemoSchema,
} from './compositions/GreenScreenDemo';
import { calculateLaoTanAdMetadata, LaoTanAd } from './compositions/LaoTanAd';
import { defaultLaoTanAdProps, LaoTanAdSchema } from './types/laotanAd';
import { defaultPromoProps, PromoSchema } from './types/promo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CommercialPromo-Landscape"
        component={CommercialPromo}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
        schema={PromoSchema}
        defaultProps={defaultPromoProps}
      />
      <Composition
        id="CommercialPromo-Portrait"
        component={CommercialPromo}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1920}
        schema={PromoSchema}
        defaultProps={defaultPromoProps}
      />
      <Composition
        id="DigitalHuman-GreenScreen"
        component={GreenScreenDemo}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        schema={GreenScreenDemoSchema}
        defaultProps={defaultGreenScreenProps}
      />
      <Composition
        id="LaoTanAd-Portrait"
        component={LaoTanAd}
        durationInFrames={765}
        fps={30}
        width={1080}
        height={1920}
        schema={LaoTanAdSchema}
        defaultProps={defaultLaoTanAdProps}
        calculateMetadata={calculateLaoTanAdMetadata}
      />
      <Composition
        id="LaoTanAd-Landscape"
        component={LaoTanAd}
        durationInFrames={765}
        fps={30}
        width={1920}
        height={1080}
        schema={LaoTanAdSchema}
        defaultProps={defaultLaoTanAdProps}
        calculateMetadata={calculateLaoTanAdMetadata}
      />
    </>
  );
};
