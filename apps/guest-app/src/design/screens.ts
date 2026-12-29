import { Artist } from '@/screens/Artist';
import { Block } from '@/screens/Block';
import { Blocked } from '@/screens/Blocked';
import { ChangePhone } from '@/screens/ChangePhone';
import { Checkout } from '@/screens/Checkout';
import { ClaimPass } from '@/screens/ClaimPass';
import { ContactSync } from '@/screens/ContactSync';
import { DeleteAccount } from '@/screens/DeleteAccount';
import { EditProfile } from '@/screens/EditProfile';
import { Event } from '@/screens/Event';
import { Explore } from '@/screens/Explore';
import { Extras } from '@/screens/Extras';
import { Filters } from '@/screens/Filters';
import { Following } from '@/screens/Following';
import { ForceUpdate } from '@/screens/ForceUpdate';
import { Friends } from '@/screens/Friends';
import { Going } from '@/screens/Going';
import { Guestlist } from '@/screens/Guestlist';
import { GuestlistSent } from '@/screens/GuestlistSent';
import { Guests } from '@/screens/Guests';
import { Help } from '@/screens/Help';
import { Host } from '@/screens/Host';
import { Hosts } from '@/screens/Hosts';
import { Invoice } from '@/screens/Invoice';
import { Link } from '@/screens/Link';
import { Login } from '@/screens/Login';
import { LogOut } from '@/screens/LogOut';
import { Maintenance } from '@/screens/Maintenance';
import { Map } from '@/screens/Map';
import { NotificationChoices } from '@/screens/NotificationChoices';
import { Notifications } from '@/screens/Notifications';
import { Orders } from '@/screens/Orders';
import { Pass } from '@/screens/Pass';
import { PayCheck } from '@/screens/PayCheck';
import { PayFailed } from '@/screens/PayFailed';
import { Payment } from '@/screens/Payment';
import { Policies } from '@/screens/Policies';
import { Privacy } from '@/screens/Privacy';
import { Profile } from '@/screens/Profile';
import { RatePrompt } from '@/screens/RatePrompt';
import { RefundAsk } from '@/screens/RefundAsk';
import { RefundStatus } from '@/screens/RefundStatus';
import { Report } from '@/screens/Report';
import { Saved } from '@/screens/Saved';
import { Scenes } from '@/screens/Scenes';
import { Search } from '@/screens/Search';
import { SendPass } from '@/screens/SendPass';
import { Settings } from '@/screens/Settings';
import { SignInWith } from '@/screens/SignInWith';
import { Tables } from '@/screens/Tables';
import { Tickets } from '@/screens/Tickets';
import { Tiers } from '@/screens/Tiers';
import { ToastList } from '@/screens/ToastList';
import { Toasts } from '@/screens/Toasts';
import { UpdateSoft } from '@/screens/UpdateSoft';
import { UserProfile } from '@/screens/UserProfile';
import { VenueBasement } from '@/screens/VenueBasement';
import { VenueGlasshouse } from '@/screens/VenueGlasshouse';
import { VenueKila } from '@/screens/VenueKila';
import { VenueSubstation } from '@/screens/VenueSubstation';
import { Waitlist } from '@/screens/Waitlist';
import { WaitOffer } from '@/screens/WaitOffer';

import type { ComponentType } from 'react';

/** Every screen by name. */
export const SCREENS = {
  Artist,
  Block,
  Blocked,
  ChangePhone,
  Checkout,
  ClaimPass,
  ContactSync,
  DeleteAccount,
  EditProfile,
  Event,
  Explore,
  Filters,
  Following,
  ForceUpdate,
  Friends,
  Going,
  Guestlist,
  GuestlistSent,
  Guests,
  Help,
  Host,
  Hosts,
  Invoice,
  Link,
  LogOut,
  Maintenance,
  Map,
  NotificationChoices,
  Notifications,
  Orders,
  Pass,
  PayFailed,
  Payment,
  Policies,
  Privacy,
  Profile,
  RatePrompt,
  RefundStatus,
  Report,
  Saved,
  Scenes,
  Search,
  SendPass,
  Settings,
  SignInWith,
  Tables,
  Tickets,
  Tiers,
  ToastList,
  Toasts,
  UpdateSoft,
  UserProfile,
  VenueBasement,
  VenueGlasshouse,
  VenueKila,
  VenueSubstation,
  Waitlist,
  Extras,
  Login,
  PayCheck,
  RefundAsk,
  WaitOffer,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;
