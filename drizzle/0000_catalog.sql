CREATE TYPE "public"."catalog_cycle" AS ENUM('city', 'highway', 'combined', 'other');--> statement-breakpoint
CREATE TYPE "public"."catalog_evidence_field" AS ENUM('make', 'model', 'generation', 'model_year', 'engine', 'transmission', 'transmission_type', 'trim', 'availability', 'body_style', 'propulsion', 'energy_carrier', 'seats', 'isofix', 'payload', 'trunk', 'length', 'width', 'height', 'wheelbase', 'power', 'top_speed', 'zero_to_hundred', 'price', 'consumption', 'range');--> statement-breakpoint
CREATE TYPE "public"."catalog_fuel" AS ENUM('gasoline', 'ethanol', 'diesel', 'electricity', 'natural_gas', 'hydrogen');--> statement-breakpoint
CREATE TYPE "public"."catalog_media_kind" AS ENUM('photo', 'cover', 'glb');--> statement-breakpoint
CREATE TYPE "public"."catalog_price_type" AS ENUM('list', 'fipe', 'offer');--> statement-breakpoint
CREATE TYPE "public"."catalog_review_status" AS ENUM('pending', 'verified', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."catalog_source_kind" AS ENUM('manufacturer', 'inmetro', 'fipe', 'dealer', 'press', 'other');--> statement-breakpoint
CREATE TYPE "public"."catalog_value_state" AS ENUM('known', 'unknown', 'not_applicable', 'optional', 'absent');--> statement-breakpoint
CREATE TABLE "catalog_evidence" (
	"revision_id" varchar(96) NOT NULL,
	"id" varchar(96) NOT NULL,
	"version_id" varchar(96) NOT NULL,
	"source_id" varchar(96) NOT NULL,
	"field" "catalog_evidence_field" NOT NULL,
	"location" text NOT NULL,
	"reference_date" date,
	"collected_date" date NOT NULL,
	"market" varchar(2) NOT NULL,
	"model_year" integer NOT NULL,
	"variant" text NOT NULL,
	"raw_value" text,
	"raw_unit" varchar(120),
	"normalized_value" jsonb,
	"normalized_unit" varchar(120),
	"methodology" text NOT NULL,
	"condition" text,
	"value_state" "catalog_value_state" NOT NULL,
	"review_status" "catalog_review_status" NOT NULL,
	"selected" boolean NOT NULL,
	"review_note" text,
	"price_type" "catalog_price_type",
	"amount_cents" integer,
	"region" varchar(120),
	"fuel" "catalog_fuel",
	"cycle" "catalog_cycle",
	"protocol" varchar(120),
	CONSTRAINT "catalog_evidence_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "catalog_evidence_id_format" CHECK ("catalog_evidence"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "catalog_evidence_market" CHECK ("catalog_evidence"."market" = 'BR'),
	CONSTRAINT "catalog_evidence_raw_value" CHECK ("catalog_evidence"."value_state" = 'unknown' OR "catalog_evidence"."raw_value" IS NOT NULL),
	CONSTRAINT "catalog_evidence_selected_review" CHECK (NOT "catalog_evidence"."selected" OR
    ("catalog_evidence"."review_status" = 'verified' AND "catalog_evidence"."value_state" <> 'unknown')),
	CONSTRAINT "catalog_evidence_equipment_state" CHECK ("catalog_evidence"."field" = 'isofix' OR "catalog_evidence"."value_state" NOT IN ('optional', 'absent')),
	CONSTRAINT "catalog_evidence_normalized_value" CHECK ((CASE WHEN "catalog_evidence"."field" = 'price'
    THEN ("catalog_evidence"."amount_cents" IS NOT NULL) = ("catalog_evidence"."value_state" = 'known') AND "catalog_evidence"."normalized_value" IS NULL
    ELSE ("catalog_evidence"."normalized_value" IS NOT NULL) = ("catalog_evidence"."value_state" = 'known') END)
    AND ("catalog_evidence"."normalized_value" IS NULL OR jsonb_typeof("catalog_evidence"."normalized_value") IN ('number', 'string', 'boolean'))),
	CONSTRAINT "catalog_evidence_normalized_domain" CHECK (CASE
    WHEN "catalog_evidence"."value_state" <> 'known' OR "catalog_evidence"."field" = 'price' THEN true
    WHEN "catalog_evidence"."field" IN ('model_year', 'seats', 'payload', 'trunk', 'length', 'width', 'height',
      'wheelbase', 'power', 'top_speed', 'zero_to_hundred', 'consumption', 'range') THEN
      CASE WHEN jsonb_typeof("catalog_evidence"."normalized_value") = 'number' THEN
        CASE
          WHEN "catalog_evidence"."field" = 'model_year' THEN
            ("catalog_evidence"."normalized_value" #>> '{}')::numeric BETWEEN 1886 AND 9999
            AND mod(("catalog_evidence"."normalized_value" #>> '{}')::numeric, 1) = 0
          WHEN "catalog_evidence"."field" = 'seats' THEN ("catalog_evidence"."normalized_value" #>> '{}')::numeric > 0
            AND mod(("catalog_evidence"."normalized_value" #>> '{}')::numeric, 1) = 0
          WHEN "catalog_evidence"."field" IN ('payload', 'trunk') THEN ("catalog_evidence"."normalized_value" #>> '{}')::numeric >= 0
          ELSE ("catalog_evidence"."normalized_value" #>> '{}')::numeric > 0
        END
      ELSE false END
    WHEN "catalog_evidence"."field" = 'isofix' THEN "catalog_evidence"."normalized_value" = 'true'::jsonb
    ELSE jsonb_typeof("catalog_evidence"."normalized_value") = 'string' END),
	CONSTRAINT "catalog_evidence_price" CHECK (CASE WHEN "catalog_evidence"."field" = 'price'
    THEN "catalog_evidence"."price_type" IS NOT NULL AND "catalog_evidence"."reference_date" IS NOT NULL
      AND ("catalog_evidence"."amount_cents" IS NULL OR "catalog_evidence"."amount_cents" > 0)
    ELSE "catalog_evidence"."price_type" IS NULL AND "catalog_evidence"."amount_cents" IS NULL AND "catalog_evidence"."region" IS NULL END),
	CONSTRAINT "catalog_evidence_energy" CHECK (CASE WHEN "catalog_evidence"."field" IN ('consumption', 'range')
    THEN "catalog_evidence"."fuel" IS NOT NULL AND "catalog_evidence"."cycle" IS NOT NULL
      AND "catalog_evidence"."protocol" IS NOT NULL AND "catalog_evidence"."normalized_unit" IS NOT NULL
    ELSE "catalog_evidence"."fuel" IS NULL AND "catalog_evidence"."cycle" IS NULL AND "catalog_evidence"."protocol" IS NULL END),
	CONSTRAINT "catalog_evidence_units" CHECK (CASE "catalog_evidence"."field"
    WHEN 'consumption' THEN "catalog_evidence"."normalized_unit" IN ('km/L', 'L/100km', 'km/kWh', 'Wh/km', 'kWh/100km', 'MJ/km', 'km/kg', 'kg/100km', 'km/m³', 'm³/100km')
    WHEN 'range' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'km'
    WHEN 'payload' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'kg'
    WHEN 'trunk' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'L'
    WHEN 'length' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'mm'
    WHEN 'width' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'mm'
    WHEN 'height' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'mm'
    WHEN 'wheelbase' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'mm'
    WHEN 'power' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'kW'
    WHEN 'top_speed' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 'km/h'
    WHEN 'zero_to_hundred' THEN "catalog_evidence"."normalized_unit" IS NOT DISTINCT FROM 's'
    ELSE "catalog_evidence"."normalized_unit" IS NULL END),
	CONSTRAINT "catalog_evidence_performance_condition" CHECK ("catalog_evidence"."field" NOT IN ('power', 'top_speed', 'zero_to_hundred')
    OR "catalog_evidence"."value_state" <> 'known' OR "catalog_evidence"."condition" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "catalog_media" (
	"revision_id" varchar(96) NOT NULL,
	"id" varchar(96) NOT NULL,
	"version_id" varchar(96) NOT NULL,
	"source_id" varchar(96) NOT NULL,
	"kind" "catalog_media_kind" NOT NULL,
	"url" text NOT NULL,
	"active" boolean NOT NULL,
	"review_status" "catalog_review_status" NOT NULL,
	"compatibility_notes" text,
	CONSTRAINT "catalog_media_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "catalog_media_id_format" CHECK ("catalog_media"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "catalog_media_active_review" CHECK (NOT "catalog_media"."active" OR "catalog_media"."review_status" = 'verified')
);
--> statement-breakpoint
CREATE TABLE "catalog_models" (
	"revision_id" varchar(96) NOT NULL,
	"id" varchar(96) NOT NULL,
	"make" varchar(120) NOT NULL,
	"name" varchar(120) NOT NULL,
	CONSTRAINT "catalog_models_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "catalog_model_id_format" CHECK ("catalog_models"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "catalog_publication" (
	"singleton" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"revision_id" varchar(96) NOT NULL,
	CONSTRAINT "catalog_publication_singleton" CHECK ("catalog_publication"."singleton")
);
--> statement-breakpoint
CREATE TABLE "catalog_revisions" (
	"id" varchar(96) PRIMARY KEY NOT NULL,
	"parent_id" varchar(96),
	"batch_hash" varchar(64) NOT NULL,
	"published_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "catalog_revision_id_format" CHECK ("catalog_revisions"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "catalog_revision_hash_format" CHECK ("catalog_revisions"."batch_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "catalog_revision_parent_distinct" CHECK ("catalog_revisions"."id" <> "catalog_revisions"."parent_id")
);
--> statement-breakpoint
CREATE TABLE "catalog_sources" (
	"revision_id" varchar(96) NOT NULL,
	"id" varchar(96) NOT NULL,
	"kind" "catalog_source_kind" NOT NULL,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"publisher" varchar(120) NOT NULL,
	CONSTRAINT "catalog_sources_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "catalog_source_id_format" CHECK ("catalog_sources"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "catalog_versions" (
	"revision_id" varchar(96) NOT NULL,
	"id" varchar(96) NOT NULL,
	"model_id" varchar(96) NOT NULL,
	"generation" varchar(120) NOT NULL,
	"model_year" integer NOT NULL,
	"engine" varchar(120) NOT NULL,
	"transmission" varchar(120) NOT NULL,
	"trim" varchar(120) NOT NULL,
	"active" boolean NOT NULL,
	CONSTRAINT "catalog_versions_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "catalog_version_year_key" UNIQUE("revision_id","id","model_year"),
	CONSTRAINT "catalog_version_id_format" CHECK ("catalog_versions"."id" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "catalog_version_year_domain" CHECK ("catalog_versions"."model_year" BETWEEN 1886 AND 9999)
);
--> statement-breakpoint
ALTER TABLE "catalog_evidence" ADD CONSTRAINT "catalog_evidence_revision_id_catalog_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_evidence" ADD CONSTRAINT "catalog_evidence_version_year_fk" FOREIGN KEY ("revision_id","version_id","model_year") REFERENCES "public"."catalog_versions"("revision_id","id","model_year") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_evidence" ADD CONSTRAINT "catalog_evidence_source_fk" FOREIGN KEY ("revision_id","source_id") REFERENCES "public"."catalog_sources"("revision_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_revision_id_catalog_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_version_fk" FOREIGN KEY ("revision_id","version_id") REFERENCES "public"."catalog_versions"("revision_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_source_fk" FOREIGN KEY ("revision_id","source_id") REFERENCES "public"."catalog_sources"("revision_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_models" ADD CONSTRAINT "catalog_models_revision_id_catalog_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_publication" ADD CONSTRAINT "catalog_publication_revision_id_catalog_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_revisions" ADD CONSTRAINT "catalog_revision_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_sources" ADD CONSTRAINT "catalog_sources_revision_id_catalog_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_versions" ADD CONSTRAINT "catalog_versions_revision_id_catalog_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."catalog_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_versions" ADD CONSTRAINT "catalog_version_model_fk" FOREIGN KEY ("revision_id","model_id") REFERENCES "public"."catalog_models"("revision_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_evidence_selected_field" ON "catalog_evidence" USING btree ("revision_id","version_id","field") WHERE "catalog_evidence"."selected" AND "catalog_evidence"."field" NOT IN ('price', 'consumption', 'range');--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_evidence_selected_price" ON "catalog_evidence" USING btree ("revision_id","version_id","price_type",coalesce(lower("region"), '')) WHERE "catalog_evidence"."selected" AND "catalog_evidence"."field" = 'price';--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_evidence_selected_energy" ON "catalog_evidence" USING btree ("revision_id","version_id","field","fuel","cycle","normalized_unit",lower("protocol")) WHERE "catalog_evidence"."selected" AND "catalog_evidence"."field" IN ('consumption', 'range');--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_model_identity" ON "catalog_models" USING btree ("revision_id",lower("make"),lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_version_identity" ON "catalog_versions" USING btree ("revision_id","model_id",lower("generation"),"model_year",lower("engine"),lower("transmission"),lower("trim"));