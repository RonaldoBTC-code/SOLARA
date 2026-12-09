alter table public.store_referral_offers
  drop constraint store_referral_offers_provider_check,
  add constraint store_referral_offers_provider_check
    check (provider in ('tiendamia','aliexpress','amazon-us','shein','temu'));
