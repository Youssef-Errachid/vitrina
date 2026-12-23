import { BadgeCheck, Truck } from 'lucide-react'
import craftWool from '../../assets/landing/image_5.webp'
import craftCandle from '../../assets/landing/image_6.webp'
import { useLandingContent } from '../content'
import SectionEyebrow from '../components/SectionEyebrow'

const CRAFT_IMAGES = [
  { src: craftWool, altKey: 0 },
  { src: craftCandle, altKey: 1 },
]
const FEATURE_ICONS = [BadgeCheck, Truck]

export default function Craft() {
  const { lang, content, t } = useLandingContent()
  const craft = content.craft

  return (
    <section
      id="craft"
      data-section="craft"
      aria-labelledby="craft-title"
      className="border-y border-login-outline-variant bg-login-surface"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-login-gutter-xl px-login-gutter-lg py-login-section md:px-login-page-margin lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-login-gutter-md lg:col-span-6">
          {CRAFT_IMAGES.map((image, index) => (
            <div
              key={image.src}
              data-anim="craft-frame"
              className="aspect-[3/4] overflow-hidden rounded-login-xl border border-login-outline-variant bg-login-surface-container"
            >
              <div data-anim="craft-photo" className="-mt-[7.5%] h-[115%] w-full">
                <img
                  src={image.src}
                  alt={t(craft.images[image.altKey].alt)}
                  width={1024}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  data-index={index}
                />
              </div>
            </div>
          ))}
        </div>

        <div data-anim="craft-copy" className="flex flex-col gap-login-gutter-lg lg:col-span-6">
          <SectionEyebrow data-anim="craft-eyebrow" className="text-login-warm-chestnut">
            {t(craft.eyebrow)}
          </SectionEyebrow>
          <h2
            key={lang}
            id="craft-title"
            data-anim="craft-title"
            className="font-login-headline text-login-headline-lg text-login-on-surface"
          >
            {t(craft.title)}
          </h2>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {t(craft.body)}
          </p>

          <div
            data-anim="craft-features"
            className="flex flex-col gap-login-gutter-md border-t border-login-outline-variant pt-login-gutter-sm"
          >
            {craft.features.map((feature, index) => {
              const Icon = FEATURE_ICONS[index]
              return (
                <div
                  key={feature.title.en}
                  data-anim="craft-feature"
                  className="flex items-start gap-login-gutter-md"
                >
                  <span data-anim="craft-feature-icon" className="shrink-0 text-login-espresso">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-login-gutter-xs">
                    <h3 className="font-login-title text-login-title-lg text-login-on-surface">
                      {t(feature.title)}
                    </h3>
                    <p className="font-login-body text-login-body-md text-login-on-surface-variant">
                      {t(feature.body)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
