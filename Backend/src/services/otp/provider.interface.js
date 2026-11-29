/**
 * OTP Provider Interface.
 * Any SMS / OTP provider implementation must extend OtpProvider or expose:
 *   - name: string
 *   - sendOtp({ phone, code, expiresInMinutes, context }): Promise<{ provider: string, delivered: boolean, messageId?: string }>
 */
class OtpProvider {
  constructor(name) {
    this.name = name;
  }

  async sendOtp(/* payload */) {
    throw new Error(`OtpProvider(${this.name}).sendOtp() is not implemented`);
  }
}

function assertOtpProvider(provider) {
  if (!provider || typeof provider.sendOtp !== "function") {
    throw new Error(
      "Invalid OTP provider: must implement sendOtp({ phone, code, expiresInMinutes, context })"
    );
  }
  return provider;
}

module.exports = {
  OtpProvider,
  assertOtpProvider,
};
