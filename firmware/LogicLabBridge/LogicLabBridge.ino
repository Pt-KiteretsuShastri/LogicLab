#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#ifndef OLED_WIDTH
#define OLED_WIDTH 128
#endif
#ifndef OLED_HEIGHT
#define OLED_HEIGHT 64
#endif
#ifndef OLED_ADDR
#define OLED_ADDR 0x3C
#endif
Adafruit_SSD1306 oled(OLED_WIDTH, OLED_HEIGHT, &Wire, -1);
bool displayOK=false;
const int pins[]={4,5,6,7,10,11,12,13,14,15,16,17,18};
bool configured[13]={};
String line;
bool overflow=false;
int pinIndex(int p){for(int i=0;i<13;i++)if(pins[i]==p)return i;return -1;}
void reply(bool ok,long id,const String& msg){Serial.printf("%s %ld %s\n",ok?"ACK":"ERR",id,msg.c_str());}
void screen(const String &msg){if(!displayOK)return;oled.clearDisplay();oled.setTextColor(SSD1306_WHITE);oled.setTextSize(1);oled.setCursor(0,0);oled.println("LOGICLAB / BRIDGE");oled.println(msg);oled.display();}
bool digits(const String &s){if(!s.length())return false;for(unsigned i=0;i<s.length();i++)if(s[i]<'0'||s[i]>'9')return false;return true;}
struct Op{char code;int a,b;};
Op ops[32];int opCount=0;bool standalone=false;
void clearPins(){for(int i=0;i<13;i++)if(configured[i]){digitalWrite(pins[i],LOW);pinMode(pins[i],INPUT);configured[i]=false;}}
bool loadNetlist(String args){
 Op staged[32];int count=0;bool used[13]={};bool output=false;
 while(args.length()){
  if(count>=32)return false;
  int comma=args.indexOf(',');String row=comma<0?args:args.substring(0,comma);
  if(row.length()<3||row[1]!=':')return false;
  char code=row[0];int sep=row.indexOf(':',2);String sa=sep<0?row.substring(2):row.substring(2,sep);
  String sb=sep<0?"":row.substring(sep+1);if(!digits(sa)||sa.length()>3||(sep>=0&&(!digits(sb)||sb.length()>3)))return false;
  int a=sa.toInt(),b=sb.toInt();
  if(code=='C'){if(sep>=0||a>1)return false;}
  else if(code=='I'||code=='P'){int idx=pinIndex(a);if(idx<0||used[idx])return false;used[idx]=true;if(code=='I'){if(sep>=0)return false;}else{if(sep<0||b>=count||staged[b].code=='P')return false;output=true;}}
  else if(code=='N'){if(sep>=0||a>=count||staged[a].code=='P')return false;}
  else if(strchr("AODRXE",code)){if(sep<0||a>=count||b>=count||staged[a].code=='P'||staged[b].code=='P')return false;}
  else return false;
  staged[count++]={code,a,b};if(comma<0)break;if(comma==args.length()-1)return false;args=args.substring(comma+1);
 }
 if(!count||!output)return false;
 clearPins();for(int i=0;i<count;i++){ops[i]=staged[i];if(ops[i].code=='I'){pinMode(ops[i].a,INPUT_PULLUP);}else if(ops[i].code=='P'){digitalWrite(ops[i].a,LOW);pinMode(ops[i].a,OUTPUT);configured[pinIndex(ops[i].a)]=true;}}
 opCount=count;standalone=true;return true;
}
void executeNetlist(){
 bool v[32]={};String text;static unsigned long last=0;bool show=millis()-last>=250;
 for(int i=0;i<opCount;i++){Op o=ops[i];switch(o.code){case 'C':v[i]=o.a;break;case 'I':v[i]=digitalRead(o.a);break;case 'P':v[i]=v[o.b];digitalWrite(o.a,v[i]);if(show)text+="GPIO "+String(o.a)+": "+String(v[i])+"\n";break;case 'N':v[i]=!v[o.a];break;case 'A':v[i]=v[o.a]&&v[o.b];break;case 'O':v[i]=v[o.a]||v[o.b];break;case 'D':v[i]=!(v[o.a]&&v[o.b]);break;case 'R':v[i]=!(v[o.a]||v[o.b]);break;case 'X':v[i]=v[o.a]!=v[o.b];break;case 'E':v[i]=v[o.a]==v[o.b];break;}}
 if(show){screen("STANDALONE\n"+text);last=millis();}
}
void process(String msg){
 if(!msg.startsWith("LL1 ")){reply(false,0,"BAD_VERSION");return;}
 int sep=msg.indexOf(' ',4);if(sep<0||!digits(msg.substring(4,sep))){reply(false,0,"BAD_ID");return;}
 long id=msg.substring(4,sep).toInt();String cmd=msg.substring(sep+1);
 if(cmd=="HELLO"){reply(true,id,"LogicLab ESP32-S3 bridge v1");return;}
 if(cmd=="CLEAR"){standalone=false;for(int i=0;i<13;i++)if(configured[i]){digitalWrite(pins[i],LOW);pinMode(pins[i],INPUT);configured[i]=false;}screen("Outputs cleared");reply(true,id,"CLEARED");return;}
 if(cmd.startsWith("LOAD ")){if(loadNetlist(cmd.substring(5)))reply(true,id,"NETLIST_RUNNING");else reply(false,id,"INVALID_NETLIST");return;} if(!cmd.startsWith("OUT ")){reply(false,id,"UNSUPPORTED");return;}
 String args=cmd.substring(4);bool used[13]={};uint8_t values[13]={};int count=0;
 while(args.length()){
  int comma=args.indexOf(',');String item=comma<0?args:args.substring(0,comma);
  int colon=item.indexOf(':');if(colon<1||!digits(item.substring(0,colon))){reply(false,id,"BAD_MAPPING");return;}
  int idx=pinIndex(item.substring(0,colon).toInt());String val=item.substring(colon+1);
  if(idx<0||used[idx]||(val!="0"&&val!="1")){reply(false,id,"BAD_MAPPING");return;}
  used[idx]=true;values[idx]=val=="1";count++;
  if(comma<0)break;if(comma==args.length()-1){reply(false,id,"BAD_MAPPING");return;}args=args.substring(comma+1);
 }
 if(!count){reply(false,id,"EMPTY_MAPPING");return;}
 standalone=false;String text;
 for(int i=0;i<13;i++){if(used[i]){digitalWrite(pins[i],values[i]);pinMode(pins[i],OUTPUT);configured[i]=true;text+="GPIO "+String(pins[i])+": "+String(values[i])+"\n";}else if(configured[i]){digitalWrite(pins[i],LOW);pinMode(pins[i],INPUT);configured[i]=false;}}
 screen(text);reply(true,id,"UPDATED");
}
void setup(){Serial.begin(115200);Wire.begin(8,9);displayOK=oled.begin(SSD1306_SWITCHCAPVCC,OLED_ADDR);screen("Waiting for USB");line.reserve(512);}
void loop(){if(standalone)executeNetlist();while(Serial.available()){char ch=Serial.read();if(ch=='\n'){if(!overflow){line.trim();process(line);}else reply(false,0,"PAYLOAD_LIMIT");line="";overflow=false;}else if(ch!='\r'&&!overflow){if(line.length()>=511){overflow=true;line="";}else line+=ch;}}}

