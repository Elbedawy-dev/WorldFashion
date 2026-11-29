const { OtpProvider } = require("./provider.interface");

class ConsoleOtpProvider extends OtpProvider {
  constructor() {
    super("console");
  }

  async sendOtp({ phone, code, expiresInMinutes, context = {} }) {
    const shopTag = context.shopId ? ` shopId=${context.shopId}` : "";
    console.log(
      `[OTP:console] phone=${phone} code=${code} expiresIn=${expiresInMinutes}m${shopTag}`
    );
    return {
      provider: this.name,
      delivered: true,
    };
  }
}

module.exports = new ConsoleOtpProvider();
