# Grammar reference workflow

Start with a construction in an ordinary Chat or Homework turn. A match is a narrow reading of the current question. It does not validate the entire sentence or certify a learner's textbook. The application keeps the question and its normal history locally. Looking up a rule needs no external request. Opening a citation is a separate navigation to the University of Texas at Austin's *Tex's French Grammar*, in English, with no referrer or learner text in the URL.

For example, in a question about the ending of *elles sont arrivées*, the local morphology adapter checks the lemma, past participle, feminine gender and plural number. The rule supplies the explanation in the selected response language, a contrast and a source. An ambiguous gender, disagreement or unrelated adjective cannot pass this participle check. A supported request for another example must match both the preceding question and the preceding example. Changing the subject recomputes the match. Multiple matches request clarification. Unmatched turns still use the existing application routes and may reach Qwen. They receive no grammar citation.

## Coverage ledger

The links support the central construction. Local explanations, example sentences, linguistic heuristics and app decisions are Parléo's own. The material is a starter set for A1 learners and does not cover every exception.

| Rule key | What to check | Reference |
| --- | --- | --- |
| near | Near future | [Tex’s French Grammar][taf1] |
| negative-position | Negative word order | [Tex’s French Grammar][neg1] |
| reflexive | Pronominal verbs | [Tex’s French Grammar][vpr1] |
| place | Place pronoun | [Tex’s French Grammar][pro6] |
| amount | Quantity pronoun | [Tex’s French Grammar][pro7] |
| duration | Ongoing, bounded and intended durations | [Time expressions][prep1] |
| age | Years with avoir | [Avoir][virr2] |
| sensation | Bodily states | [Expressions with avoir][virr3] |
| degree | Position of an adverb relative to a verb or adjective | [Adverbs][adv2] |
| quantity | Quantity expressions with de | [Quantity][det8] |
| contract | Definite articles combined with à or de | [Contractions][pre2] |
| negation | Direct objects under ordinary negation | [Indefinite articles][det4] |
| front-adjective | Plural des before an adjective | [Indefinite articles][det4] |
| mass | Partitives under negation | [Partitive articles][det5] |
| relative | Missing subject or direct object | [Relative pronouns][pror1] |
| stressed | Pronouns following a preposition | [Stressed forms][pro4] |
| indirect | Personal indirect objects | [Indirect object pronouns][pro8] |
| restrict | Restriction with ne … que | [Negation and restriction][neg4] |
| necessity | Obligation with il faut | [Impersonal expressions][vim1] |
| impersonal | Expletive subject il | [Impersonal expressions][vim1] |
| on | Third person singular verb | [Subjects][pro2] |
| identification | Naming a person and stating a profession | [Identification][pro3] |
| participle | Non-reflexive verbs using être in the passé composé | [Agreement][tap3] |
| knowledge | Knowing how and being familiar | [Knowing][virr10] |
| possessive | Feminine singular before a vowel sound | [Possessives][det6] |
| demonstrative | Gender, number and initial sound | [Demonstratives][det7] |

## Adding or correcting a rule

1. Read the relevant source. Check scope and exceptions. Write original examples and concise explanations in all three languages. Keep citations separate from generated text.
2. Update grammar_library.py, grammar_match.py and the link allowlist in web/chat.js together. Keep stored revisions stable and support previously saved links when changing the schema.
3. Add a positive probe and neighboring negative cases. Exercise explicit short-answer requests, instructions to translate or rewrite, false premises, ambiguous prompts and a subject switch. Check the link after reload with a disposable login.
4. Run the [comparison protocol](grammar-trial.md). Keep the evaluation prompts out of the application and out of model requests except for the current learner conversation.

[prep1]: https://www.laits.utexas.edu/tex/gr/prep1.html
[virr2]: https://www.laits.utexas.edu/tex/gr/virr2.html
[virr3]: https://www.laits.utexas.edu/tex/gr/virr3.html
[adv2]: https://www.laits.utexas.edu/tex/gr/adv2.html
[det8]: https://www.laits.utexas.edu/tex/gr/det8.html
[pre2]: https://www.laits.utexas.edu/tex/gr/pre2.html
[det4]: https://www.laits.utexas.edu/tex/gr/det4.html
[det5]: https://www.laits.utexas.edu/tex/gr/det5.html
[pror1]: https://www.laits.utexas.edu/tex/gr/pror1.html
[pro4]: https://www.laits.utexas.edu/tex/gr/pro4.html
[pro8]: https://www.laits.utexas.edu/tex/gr/pro8.html
[neg4]: https://www.laits.utexas.edu/tex/gr/neg4.html
[vim1]: https://www.laits.utexas.edu/tex/gr/vim1.html
[pro2]: https://www.laits.utexas.edu/tex/gr/pro2.html
[pro3]: https://www.laits.utexas.edu/tex/gr/pro3.html
[tap3]: https://www.laits.utexas.edu/tex/gr/tap3.html
[virr10]: https://www.laits.utexas.edu/tex/gr/virr10.html
[det6]: https://www.laits.utexas.edu/tex/gr/det6.html
[det7]: https://www.laits.utexas.edu/tex/gr/det7.html
[pro7]: https://www.laits.utexas.edu/tex/gr/pro7.html
[pro6]: https://www.laits.utexas.edu/tex/gr/pro6.html
[taf1]: https://www.laits.utexas.edu/tex/gr/taf1.html
[neg1]: https://www.laits.utexas.edu/tex/gr/neg1.html
[vpr1]: https://www.laits.utexas.edu/tex/gr/vpr1.html
