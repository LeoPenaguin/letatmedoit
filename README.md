# L'État me doit

Dépose tes reçus fiscaux de dons, le site les lit, les range par année et te dit quoi déclarer sur impots.gouv, dans quelle case. Il te dit aussi si un don oublié peut encore être réclamé. Gratuit, open source, chiffré de bout en bout. Nom provisoire.

## Lancer le projet

Prérequis : Node 26, pnpm et Docker.

```sh
pnpm install
pnpm exec playwright install chromium webkit # navigateurs des tests
cp .env.example .env
docker compose up -d # Postgres, Mailpit for the mails (http://localhost:8025), Garage for the encrypted receipts
pnpm dev # joue aussi les migrations en attente au démarrage
```

Les autres commandes (lint, types, tests, build) sont dans [CLAUDE.md](CLAUDE.md#commandes-créées-au-démarrage).

## Production

```sh
docker build -t letatmedoit .
docker run --env-file .env -p 3000:3000 letatmedoit
```

Les variables sont celles de [.env.example](.env.example). Au démarrage, le serveur joue les migrations en attente (`drizzle/`, embarqué dans l'image) : pas d'étape à part. Une seule instance à la fois : avec plusieurs, il faudra jouer les migrations avant de les lancer.

## Documentation

Le produit et la mise en place du projet sont décrits dans [docs/](docs/README.md).

## Licence

[AGPL-3.0](LICENSE) : tu peux réutiliser, modifier et héberger ce code, à condition de publier tes modifications sous la même licence, y compris quand il tourne comme service en ligne.
