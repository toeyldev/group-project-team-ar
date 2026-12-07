import {SIK} from "SpectaclesInteractionKit.lspkg/SIK"
import {HandType} from "SpectaclesInteractionKit.lspkg/Providers/HandInputData/HandType"

const HANDS: HandType[] = ["left", "right"]
// Same "open palm toward the glasses" test that AutoCheckOff uses to cancel a check-off
const OPEN_PINCH_STRENGTH = 0.3
const OPEN_HAND_LENGTH_CM = 12

@component
export class HandStatusIndicator extends BaseScriptComponent {
  @input
  @hint("Text component that shows which hands are tracked and pinching")
  statusText: Text

  private tracked = {left: false, right: false}
  private pinching = {left: false, right: false}
  private palm = {left: false, right: false}

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      HANDS.forEach((type) => {
        const hand = SIK.HandInputData.getHand(type)
        hand.onHandFound.add(() => this.setTracked(type, true))
        hand.onHandLost.add(() => {
          this.pinching[type] = false
          this.setTracked(type, false)
        })
        hand.onPinchDown.add(() => this.setPinching(type, true))
        hand.onPinchUp.add(() => this.setPinching(type, false))
        hand.onPinchCancel.add(() => this.setPinching(type, false))
      })
      this.refresh()
    })
    // Open palm has no event, so check it every frame and refresh only when it changes
    this.createEvent("UpdateEvent").bind(() => {
      let changed = false
      HANDS.forEach((type) => {
        const open = this.isPalmOpen(type)
        if (open !== this.palm[type]) {
          this.palm[type] = open
          changed = true
        }
      })
      if (changed) {
        this.refresh()
      }
    })
  }

  /** Open hand with the palm facing the glasses (the cancel gesture) */
  private isPalmOpen(type: HandType): boolean {
    const hand = SIK.HandInputData.getHand(type)
    if (!hand.isTracked() || !hand.isFacingCamera()) {
      return false
    }
    const strength = hand.getPinchStrength()
    if (strength === null || strength > OPEN_PINCH_STRENGTH || !hand.wrist || !hand.middleTip) {
      return false
    }
    return hand.wrist.position.distance(hand.middleTip.position) >= OPEN_HAND_LENGTH_CM
  }

  private setTracked(type: HandType, value: boolean): void {
    this.tracked[type] = value
    print(`[HandStatusIndicator] ${type} hand ${value ? "detected" : "lost"}`)
    this.refresh()
  }

  private setPinching(type: HandType, value: boolean): void {
    this.pinching[type] = value
    print(`[HandStatusIndicator] ${type} hand ${value ? "pinch" : "release"}`)
    this.refresh()
  }

  private describe(type: HandType): string {
    const label = type === "left" ? "Left" : "Right"
    if (!this.tracked[type]) {
      return `${label}: not detected`
    }
    if (this.pinching[type]) {
      return `${label}: PINCH`
    }
    return `${label}: ${this.palm[type] ? "PALM" : "detected"}`
  }

  private refresh(): void {
    if (!this.statusText) {
      return
    }
    this.statusText.text = `${this.describe("left")}\n${this.describe("right")}`
  }
}
