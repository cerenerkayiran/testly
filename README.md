# Testly

generates exam questions in Turkish and English.

try it: https://testly.cerenerkayiran.uk


## what it does

you type a subject and some topics, pick a difficulty, and choose how many open-ended, multiple choice and true/false questions you want. if you don't like one, you can regenerate just that one.

when you're happy with it, you can save the questions and the answer key as separate word files, ready to print.

if you switch the language, the questions get translated too.

## running it locally

you need node and a free gemini api key from [google ai studio](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/cerenerkayiran/testly.git
cd testly
npm install
```

make a `.env.local` file and put your key in it:

```
GEMINI_API_KEY=your_key
```

then:

```bash
npm run dev
```

and open http://localhost:3000

## built with

Next.js, Typescript, Tailwind, and Gemini for the questions. the word files are made with docx.

## notes

- it used to run on gpt-4o through github's free models. github removed the free tier, so i moved it to gemini.
- read the questions before you print them, ai gets things wrong sometimes.
