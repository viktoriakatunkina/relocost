import fs from "fs";
import os from "os";
import { createClient } from "@supabase/supabase-js";

const key = fs.readFileSync(os.homedir() + "/.relocost/supabase_service_role_key", "utf8").trim();
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key);
const { data, error } = await supabase
  .from("blog_posts")
  .select("content_md")
  .eq("slug", "reyting-stran-dlya-pereezda-iz-rossii-2027")
  .maybeSingle();
if (error) {
  console.error(error);
  process.exit(1);
}
console.log("len", data.content_md.length);
console.log(JSON.stringify(data.content_md.slice(0, 900)));
console.log("---END---");
console.log(JSON.stringify(data.content_md.slice(-900)));
