<script lang="ts">
  // ponytail: a showcase of the Prune theme for issue #40, to delete once the real screens use every component.
  import * as Accordion from '@letatmedoit/ui/components/ui/accordion/index.ts'
  import * as AlertDialog from '@letatmedoit/ui/components/ui/alert-dialog/index.ts'
  import { Badge } from '@letatmedoit/ui/components/ui/badge/index.ts'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Card from '@letatmedoit/ui/components/ui/card/index.ts'
  import { Checkbox } from '@letatmedoit/ui/components/ui/checkbox/index.ts'
  import * as Empty from '@letatmedoit/ui/components/ui/empty/index.ts'
  import * as Field from '@letatmedoit/ui/components/ui/field/index.ts'
  import { Input } from '@letatmedoit/ui/components/ui/input/index.ts'
  import * as Item from '@letatmedoit/ui/components/ui/item/index.ts'
  import { Progress } from '@letatmedoit/ui/components/ui/progress/index.ts'
  import * as RadioGroup from '@letatmedoit/ui/components/ui/radio-group/index.ts'
  import * as Select from '@letatmedoit/ui/components/ui/select/index.ts'
  import * as Sheet from '@letatmedoit/ui/components/ui/sheet/index.ts'
  import { Toaster } from '@letatmedoit/ui/components/ui/sonner/index.ts'
  import * as Table from '@letatmedoit/ui/components/ui/table/index.ts'
  import { Textarea } from '@letatmedoit/ui/components/ui/textarea/index.ts'
  import { toast } from 'svelte-sonner'

  const KINDS = [
    { value: 'generalInterest', label: 'Autre chose' },
    { value: 'personsInNeed', label: 'Aide des personnes en difficulté' },
  ]
  let kind = $state('generalInterest')
  const kindLabel = $derived(KINDS.find((item) => item.value === kind)?.label)
</script>

<svelte:head>
  <title>Démonstration du thème</title>
</svelte:head>

<Toaster />

<main class="mx-auto flex max-w-3xl flex-col gap-8 p-8">
  <h1 class="text-[32px] font-semibold">Démonstration du thème</h1>
  <p class="text-muted-foreground">Exemple fictif. L'apparence suit le réglage du Mac, clair ou sombre.</p>

  <Card.Root>
    <Card.Header>
      <Card.Title>L'État te doit 150 €</Card.Title>
      <Card.Description>Cette somme baisse l'impôt que tu paies.</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-wrap gap-3">
      <Button>Voir quoi faire</Button>
      <Button variant="outline">Choisir des fichiers</Button>
      <Button variant="ghost">Annuler</Button>
      <Button variant="link">Pourquoi ?</Button>
      <Badge>À réclamer</Badge>
      <Badge variant="outline">Déclarés</Badge>
    </Card.Content>
  </Card.Root>

  <Field.Set>
    <Field.Legend>Vérifier un reçu</Field.Legend>
    <Field.Group>
      <Field.Field>
        <Field.Label for="organization">Organisme</Field.Label>
        <Input id="organization" value="Chorale du Vieux Port" />
      </Field.Field>
      <Field.Field>
        <Field.Label for="note">Note</Field.Label>
        <Textarea id="note" placeholder="Facultatif" />
      </Field.Field>
      <Field.Field>
        <Field.Label for="kind">Que fait surtout cette association ?</Field.Label>
        <Select.Root type="single" bind:value={kind}>
          <Select.Trigger id="kind">{kindLabel}</Select.Trigger>
          <Select.Content>
            {#each KINDS as item (item.value)}
              <Select.Item value={item.value} label={item.label} />
            {/each}
          </Select.Content>
        </Select.Root>
      </Field.Field>
      <RadioGroup.Root value="light">
        {#each [['system', 'Comme l’appareil'], ['light', 'Clair'], ['dark', 'Sombre']] as [value, label] (value)}
          <Field.Field orientation="horizontal">
            <RadioGroup.Item {value} id={`mode-${value}`} />
            <Field.Label for={`mode-${value}`}>{label}</Field.Label>
          </Field.Field>
        {/each}
      </RadioGroup.Root>
      <Field.Field orientation="horizontal">
        <Checkbox id="european" />
        <Field.Label for="european">Établi dans un autre pays européen</Field.Label>
      </Field.Field>
      <Field.Field>
        <Field.Label for="reading">Lecture du reçu</Field.Label>
        <Progress id="reading" value={60} />
      </Field.Field>
    </Field.Group>
  </Field.Set>

  <Item.Group>
    <Item.Root variant="outline">
      <Item.Content>
        <Item.Title>Chorale du Vieux Port</Item.Title>
        <Item.Description>12 mars 2026, à vérifier</Item.Description>
      </Item.Content>
      <Item.Actions>40 €</Item.Actions>
    </Item.Root>
  </Item.Group>

  <Table.Root>
    <Table.Caption>Exemple fictif</Table.Caption>
    <Table.Header>
      <Table.Row>
        <Table.Head>Case</Table.Head>
        <Table.Head>Montant à écrire</Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      <Table.Row>
        <Table.Cell>7UF</Table.Cell>
        <Table.Cell>40 €</Table.Cell>
      </Table.Row>
    </Table.Body>
  </Table.Root>

  <Accordion.Root type="single">
    <Accordion.Item value="why">
      <Accordion.Trigger>Pourquoi cette case ?</Accordion.Trigger>
      <Accordion.Content>Un exemple d'explication courte, avec le lien officiel.</Accordion.Content>
    </Accordion.Item>
  </Accordion.Root>

  <Empty.Root>
    <Empty.Header>
      <Empty.Title>Ajoute ton premier reçu</Empty.Title>
      <Empty.Description>Photo, PDF ou capture, un ou plusieurs à la fois.</Empty.Description>
    </Empty.Header>
  </Empty.Root>

  <div class="flex flex-wrap gap-3">
    <AlertDialog.Root>
      <AlertDialog.Trigger>
        {#snippet child({ props })}
          <Button variant="destructive" {...props}>Jeter ce brouillon</Button>
        {/snippet}
      </AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>Jeter ce brouillon ?</AlertDialog.Title>
          <AlertDialog.Description>Il ira dans la corbeille.</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Annuler</AlertDialog.Cancel>
          <AlertDialog.Action>Jeter</AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
    <Sheet.Root>
      <Sheet.Trigger>
        {#snippet child({ props })}
          <Button variant="outline" {...props}>Voir les étapes</Button>
        {/snippet}
      </Sheet.Trigger>
      <Sheet.Content>
        <Sheet.Header>
          <Sheet.Title>Les étapes</Sheet.Title>
          <Sheet.Description>Un exemple de panneau latéral.</Sheet.Description>
        </Sheet.Header>
      </Sheet.Content>
    </Sheet.Root>
    <Button variant="outline" type="button" onclick={() => toast.success('Reçu enregistré.')}>Enregistrer</Button>
  </div>
</main>
