export const secondTryLines={
  "second-shop-ask":{
    en:"My turn! A new customer. What change should I give back?",
    hi:"अब मेरी बारी! नया ग्राहक आया। मैं कितने रुपये वापस दूँ?",
    kn:"ಈಗ ನನ್ನ ಸರದಿ! ಹೊಸ ಗ್ರಾಹಕರು ಬಂದಿದ್ದಾರೆ. ಎಷ್ಟು ಚಿಲ್ಲರೆ ಕೊಡಲಿ?",
  },
  "second-shop-win":{
    en:"I kept the price and gave the rest back. I did it!",
    hi:"मैंने दाम रखे और बाकी पैसे लौटा दिए। हो गया!",
    kn:"ಬೆಲೆಯಷ್ಟು ಇಟ್ಟುಕೊಂಡು ಉಳಿದ ಹಣವನ್ನು ಕೊಟ್ಟೆ. ಆಯಿತು!",
  },
  "second-water-ask":{
    en:"Let's try two empty cups. Which one will get drops on the outside?",
    hi:"दो खाली कप आज़माएँ। किस कप के बाहर बूँदें आएँगी?",
    kn:"ಎರಡು ಖಾಲಿ ಕಪ್‌ಗಳನ್ನು ನೋಡೋಣ. ಯಾವುದರ ಹೊರಗೆ ಹನಿಗಳು ಬರುತ್ತವೆ?",
  },
  "second-water-win":{
    en:"Drops on the cold cup! It was empty. The water came from the air.",
    hi:"ठंडे कप पर बूँदें! कप खाली था। पानी हवा से आया।",
    kn:"ತಣ್ಣನೆಯ ಕಪ್ ಮೇಲೆ ಹನಿಗಳು! ಕಪ್ ಖಾಲಿಯಾಗಿತ್ತು. ನೀರು ಗಾಳಿಯಿಂದ ಬಂತು.",
  },
  "second-water-observe":{
    en:"Look at the cold cup. It got drops even though it was empty!",
    hi:"ठंडे कप को देखो। वह खाली था, फिर भी उस पर बूँदें आईं!",
    kn:"ತಣ್ಣನೆಯ ಕಪ್ ನೋಡು. ಅದು ಖಾಲಿಯಾಗಿದ್ದರೂ ಅದರ ಮೇಲೆ ಹನಿಗಳು ಬಂದವು!",
  },
} as const;

export type SecondTryLine=keyof typeof secondTryLines;
