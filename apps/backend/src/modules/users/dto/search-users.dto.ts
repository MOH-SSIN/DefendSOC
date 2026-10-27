import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';

export class SearchUsersDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;
}

/*
    # INFO PLUS IMPORTANT POUR RECHERCHE ICI OK !! (WebSockets et HTTP (REST))

        + la barre de recherche ne doit pas utiliser les WebSockets.
            Elle doit se faire via une simple requete HTTP GET (REST API).

        + WebSockets : Les WebSockets sont conçus pour la communication temps
            réel en double sens poussée par le serveur (ex : msg chat , notification ,
            statut en ligne/hors-ligne, mise a jour tableau de bord fcas dyalna)
        
        + HTTP (REST) : La recherche est une seule action kibdaha ghi User ok 
            (ex : `Je tape un texte, donne-moi le resultat`) avec ne requet 
            GET /users?search=... 

        + Le pattern(نمط/نموذج) standard en production (Frontend) :
            Pour eviter de surcharger le backend a chaque lettre tapee,
            le frontend utilise la technique du Debouncing :
        
        [ User tape ] ──(Attend ~300ms sans frappe)──► [ Requête HTTP GET /users?search=mohcine ] ──► [ Affichage des suggestions ]

        + Sans Debouncing : Taper "mohcine" envoie 7 requêtes HTTP au serveur
            (m, mo, moh, mohc, mohci, mohcin, mohcine).

        + Avec Debouncing : Taper "mohcine" attend que User s'arrête de taper puis envoie 1 seule requête HTTP.
    
    #
*/